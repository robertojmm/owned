import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, test } from 'node:test';
import type { NestApplication } from '@nestjs/core';
import { type Kysely, sql } from 'kysely';

import { RECOVERY_LIMIT, RecoveryCodeResponseSchema } from '@owned/account-infrastructure';
import type { UnknownAny } from '@owned/custom-types';
import type { Database } from '@owned/database';

import {
  callAuth,
  readCookie,
  signUp,
  signUpWithInvitation,
  startTestApp,
} from './test-support/test-app.js';

const PASSWORD = 'Password1234!';
const DUNE = { isbn: '9788497596671', bookId: 'OL893415W', title: 'Dune' };
const HOBBIT = { isbn: '9780261102217', bookId: 'OL27482W', title: 'The Hobbit' };

describe('Account API', () => {
  let app: NestApplication;
  let db: Kysely<Database>;
  let url: string;
  let lastIp = 0;

  const nextIp = () => `10.9.${Math.floor(++lastIp / 250)}.${lastIp % 250}`;

  async function call(method: string, path: string, cookie: string, body?: object, ip = nextIp()) {
    const response = await fetch(`${url}/api/v1/${path}`, {
      method,
      headers: { cookie, 'x-real-ip': ip, ...(body && { 'content-type': 'application/json' }) },
      body: body && JSON.stringify(body),
    });

    return response;
  }

  async function json(method: string, path: string, cookie: string, body?: object) {
    const response = await call(method, path, cookie, body);
    const text = await response.text();

    return { status: response.status, body: (text ? JSON.parse(text) : null) as UnknownAny };
  }

  async function ok(method: string, path: string, cookie: string, body?: object) {
    const answer = await json(method, path, cookie, body);
    assert.ok(answer.status < 300, `${method} ${path}: ${JSON.stringify(answer.body)}`);

    return answer.body;
  }

  const auth = (path: string, body: object, cookie = '') =>
    callAuth(url, path, body, { cookie, 'x-real-ip': nextIp() });

  const signIn = async (username: string, password = PASSWORD) =>
    readCookie(await auth('sign-in/username', { username, password }));

  const isSignedIn = async (cookie: string) => {
    const response = await fetch(`${url}/api/auth/get-session?disableCookieCache=true`, {
      headers: { cookie, origin: url },
    });

    return (await response.json()) !== null;
  };

  before(async () => {
    const started = await startTestApp();
    ({ app, url, db } = started);

    for (const { isbn, bookId, title } of [DUNE, HOBBIT]) {
      started.metadataProvider.editions.set(isbn, {
        book: { source: { provider: 'open-library', bookId }, title, authors: ['Someone'] },
        edition: { title, publisher: 'Nova' },
      });
    }
  });

  after(() => app?.close());

  test('is only for signed-in users, but for the recovery', async () => {
    for (const [method, path] of [
      ['GET', 'account/recovery-code'],
      ['POST', 'account/recovery-code'],
      ['GET', 'account/export'],
    ]) {
      assert.equal((await call(method, path, '')).status, 401, `${method} ${path}`);
    }
    assert.equal(
      (await json('POST', 'account/recover', '', { username: 'x', code: 'y', newPassword: 'z' }))
        .status,
      400,
    );
  });

  test('changing the password signs the other devices out', async () => {
    const phone = await signUp(url, 'ChangesIt');
    const laptop = await signIn('changesit');

    const response = await auth(
      'change-password',
      { currentPassword: PASSWORD, newPassword: 'another password', revokeOtherSessions: false },
      phone,
    );
    assert.equal(response.status, 200, await response.clone().text());

    assert.equal(await isSignedIn(laptop), false);
    assert.equal(await isSignedIn(await readCookie(response)), true);
    assert.equal(
      (await auth('sign-in/username', { username: 'changesit', password: PASSWORD })).status,
      401,
    );
    assert.ok(await signIn('changesit', 'another password'));
  });

  test('a wrong current password changes nothing', async () => {
    const cookie = await signUp(url, 'KeepsIt');
    const response = await auth(
      'change-password',
      { currentPassword: 'not the password', newPassword: 'another password' },
      cookie,
    );

    assert.equal(response.status, 400);
    assert.ok(await signIn('keepsit'));
  });

  test('a recovery code sets a new password, signs out everywhere, and is swapped for another', async () => {
    const cookie = await signUp(url, 'Forgetful');
    assert.deepEqual(await ok('GET', 'account/recovery-code', cookie), { hasCode: false });

    const { code } = RecoveryCodeResponseSchema.validate(
      await ok('POST', 'account/recovery-code', cookie),
    );
    assert.match(code, /^[0-9A-Z]{4}(-[0-9A-Z]{4}){3}$/);
    const status = await ok('GET', 'account/recovery-code', cookie);
    assert.equal(status.hasCode, true);
    assert.ok(Date.parse(status.createdAt));

    const stored = await db.selectFrom('recoveryCode').select('codeHash').executeTakeFirstOrThrow();
    assert.doesNotMatch(stored.codeHash, new RegExp(code.replaceAll('-', ''), 'i'));

    const recovered = await json('POST', 'account/recover', '', {
      username: 'FORGETFUL',
      code: code.toLowerCase().replaceAll('-', ' '),
      newPassword: 'a brand new one',
    });
    assert.equal(recovered.status, 200, JSON.stringify(recovered.body));
    assert.notEqual(recovered.body.code, code);

    assert.equal(await isSignedIn(cookie), false);
    const fresh = await signIn('forgetful', 'a brand new one');
    assert.equal((await ok('GET', 'account/recovery-code', fresh)).hasCode, true);

    const again = await json('POST', 'account/recover', '', {
      username: 'forgetful',
      code,
      newPassword: 'yet another one',
    });
    assert.equal(again.status, 401);
  });

  test('a recovery that fails halfway changes nothing: the code, the password and the sessions stay', async () => {
    const cookie = await signUp(url, 'Unlucky');
    const { code } = await ok('POST', 'account/recovery-code', cookie);
    await sql`
      create function refuse_recovery_codes() returns trigger language plpgsql as $$
      begin raise exception 'the database broke down'; end $$
    `.execute(db);
    await sql`
      create trigger refuse_recovery_codes before insert on recovery_code
      for each row execute function refuse_recovery_codes()
    `.execute(db);

    try {
      const failed = await json('POST', 'account/recover', '', {
        username: 'unlucky',
        code,
        newPassword: 'a brand new one',
      });
      assert.equal(failed.status, 500);
    } finally {
      await sql`drop trigger refuse_recovery_codes on recovery_code`.execute(db);
      await sql`drop function refuse_recovery_codes()`.execute(db);
    }

    assert.ok(await isSignedIn(cookie), 'the sessions are still open');
    assert.ok(await signIn('unlucky'), 'the old password still works');
    const recovered = await json('POST', 'account/recover', '', {
      username: 'unlucky',
      code,
      newPassword: 'a brand new one',
    });
    assert.equal(recovered.status, 200, 'the code still works');
    assert.equal(await isSignedIn(cookie), false);
  });

  test('a new code makes the one before useless', async () => {
    const cookie = await signUp(url, 'TwoCodes');
    const { code: old } = await ok('POST', 'account/recovery-code', cookie);
    await ok('POST', 'account/recovery-code', cookie);

    const answer = await json('POST', 'account/recover', '', {
      username: 'twocodes',
      code: old,
      newPassword: 'a brand new one',
    });
    assert.equal(answer.status, 401);
  });

  test('a wrong name and a wrong code are told apart from nothing', async () => {
    const cookie = await signUp(url, 'Guarded');
    const { code } = await ok('POST', 'account/recovery-code', cookie);

    const unknown = await json('POST', 'account/recover', '', {
      username: 'nobody_here',
      code,
      newPassword: 'a brand new one',
    });
    const wrong = await json('POST', 'account/recover', '', {
      username: 'guarded',
      code: '0000-0000-0000-0000',
      newPassword: 'a brand new one',
    });

    assert.equal(unknown.status, 401);
    assert.deepEqual(unknown.body, wrong.body);
    assert.equal(
      (
        await json('POST', 'account/recover', '', {
          username: 'guarded',
          code: 'nope!',
          newPassword: 'a brand new one',
        })
      ).status,
      422,
    );
    assert.ok(await isSignedIn(cookie));
  });

  test('turns away whoever keeps guessing', async () => {
    const ip = '10.200.0.1';
    const statuses: number[] = [];

    for (let attempt = 0; attempt <= RECOVERY_LIMIT.max; attempt++) {
      const response = await call(
        'POST',
        'account/recover',
        '',
        { username: 'guarded', code: '0000-0000-0000-0000', newPassword: 'a brand new one' },
        ip,
      );
      statuses.push(response.status);
    }

    assert.deepEqual(statuses.slice(0, -1), Array(RECOVERY_LIMIT.max).fill(401));
    assert.equal(statuses.at(-1), 429);
  });

  test('the export has everything about the reader, as JSON or as CSV', async () => {
    const cookie = await signUp(url, 'Exporter');
    const dune = (await ok('GET', `catalog/editions/${DUNE.isbn}`, cookie)).book.id;
    await ok('GET', `catalog/editions/${HOBBIT.isbn}`, cookie);
    await ok('POST', 'collection/owned-books', cookie, { bookId: dune, isbn: DUNE.isbn });
    await ok('POST', 'collection/wanted-books', cookie, { isbn: HOBBIT.isbn });
    await ok('PUT', `reading/books/${dune}/readings/${randomUUID()}`, cookie, {
      isFinished: true,
      finishedOn: '2026-02-01',
    });
    await ok('PUT', `reading/books/${dune}/rating`, cookie, { rating: 5 });
    await ok('PUT', `reading/books/${dune}/review`, cookie, {
      text: 'Sand, "spice"',
      hasSpoilers: false,
    });
    await ok('POST', 'catalog/books', cookie, { title: 'My diary', authors: ['Me'] });
    await ok('PUT', `reading/goals/${new Date().getUTCFullYear()}`, cookie, { target: 12 });

    const response = await call('GET', 'account/export', cookie);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type') ?? '', /application\/json/);
    assert.match(
      response.headers.get('content-disposition') ?? '',
      /^attachment; filename="owned-exporter-\d{4}-\d{2}-\d{2}\.json"$/,
    );
    assert.equal(response.headers.get('cache-control'), 'no-store');
    const data = (await response.json()) as UnknownAny;

    assert.equal(data.account.username, 'Exporter');
    assert.deepEqual(
      data.owned.map(({ title, isbn, publisher }: UnknownAny) => ({ title, isbn, publisher })),
      [{ title: 'Dune', isbn: DUNE.isbn, publisher: 'Nova' }],
    );
    assert.deepEqual(
      data.wanted.map(({ isbn }: UnknownAny) => isbn),
      [HOBBIT.isbn],
    );
    assert.deepEqual(
      data.readings.map(({ title, finishedOn }: UnknownAny) => ({ title, finishedOn })),
      [{ title: 'Dune', finishedOn: '2026-02-01' }],
    );
    assert.equal(data.ratings[0].stars, 5);
    assert.equal(data.reviews[0].text, 'Sand, "spice"');
    assert.deepEqual(data.goals, [{ year: new Date().getUTCFullYear(), target: 12 }]);
    assert.deepEqual(data.following, []);
    assert.equal(data.invitedBy, 'admin');
    assert.deepEqual(data.invitations, []);
    assert.equal(JSON.stringify(data).includes('password'), false);

    const csv = await call('GET', 'account/export?format=csv', cookie);
    assert.match(csv.headers.get('content-type') ?? '', /text\/csv/);
    const bytes = new Uint8Array(await csv.arrayBuffer());
    assert.deepEqual([...bytes.slice(0, 3)], [0xef, 0xbb, 0xbf]);
    const lines = new TextDecoder().decode(bytes.slice(3)).split('\r\n');
    assert.equal(lines[0]?.startsWith('Title,Authors,ISBN,Shelf'), true);
    assert.equal(
      lines[1],
      `Dune,Someone,${DUNE.isbn},owned,paper,${lines[1]?.split(',')[5]},read,,2026-02-01,1,5,"Sand, ""spice"""`,
    );
    assert.equal(lines[2]?.split(',').slice(2, 4).join(','), `${HOBBIT.isbn},wanted`);

    assert.equal((await call('GET', 'account/export?format=pdf', cookie)).status, 400);
  });

  test('deleting the account needs the password, and takes everything of the reader with it', async () => {
    const cookie = await signUp(url, 'Leaving');
    const stayer = await signUp(url, 'Staying');
    const dune = (await ok('GET', `catalog/editions/${DUNE.isbn}`, cookie)).book.id;
    await ok('POST', 'collection/owned-books', cookie, { bookId: dune });
    await ok('POST', 'collection/owned-books', stayer, { bookId: dune });
    await ok('PUT', `reading/books/${dune}/readings/${randomUUID()}`, cookie, { isFinished: true });
    await ok('PUT', `reading/books/${dune}/review`, cookie, {
      text: 'Gone soon',
      hasSpoilers: false,
    });
    await ok('POST', 'catalog/books', cookie, { title: 'My diary', authors: ['Me'] });
    await ok('POST', 'account/recovery-code', cookie);
    const { id } = await db
      .selectFrom('user')
      .select('id')
      .where('username', '=', 'leaving')
      .executeTakeFirstOrThrow();

    const withoutPassword = await auth('delete-user', {}, cookie);
    assert.equal(withoutPassword.status, 400);
    assert.equal(((await withoutPassword.json()) as UnknownAny).code, 'PASSWORD_REQUIRED');
    assert.equal((await auth('delete-user', { password: 'not it' }, cookie)).status, 400);
    assert.ok(await isSignedIn(cookie));

    const deleted = await auth('delete-user', { password: PASSWORD }, cookie);
    assert.equal(deleted.status, 200, await deleted.clone().text());

    assert.equal(await isSignedIn(cookie), false);
    assert.equal(
      (await auth('sign-in/username', { username: 'leaving', password: PASSWORD })).status,
      401,
    );
    for (const table of [
      'owned_book',
      'reading',
      'review',
      'recovery_code',
      'session',
      'account',
    ]) {
      const { rows } = await sql<{ count: number }>`
        select count(*)::int as count from ${sql.table(table)} where user_id = ${id}
      `.execute(db);
      assert.equal(rows[0]?.count, 0, table);
    }
    const books = await db.selectFrom('book').select('id').where('ownerId', '=', id).execute();
    assert.equal(books.length, 0);
    assert.equal((await ok('GET', `catalog/editions/${DUNE.isbn}`, stayer)).book.id, dune);
    assert.ok(await isSignedIn(stayer));
  });

  test('the export tells whom the reader invited, and a deleted inviter leaves no trace', async () => {
    const host = await signUp(url, 'Host');
    const { code } = await ok('POST', 'invitations', host);
    await ok('POST', 'invitations', host);
    const guest = await signUpWithInvitation(url, {
      code,
      username: 'Guest',
      password: PASSWORD,
    });
    assert.equal(guest.status, 201);

    const exported = await (await call('GET', 'account/export', host)).json();
    assert.deepEqual(
      (exported as UnknownAny).invitations.map(({ usedAt, joinedAs }: UnknownAny) => [
        Boolean(usedAt),
        joinedAs,
      ]),
      [
        [true, 'Guest'],
        [false, null],
      ],
    );

    assert.equal((await auth('delete-user', { password: PASSWORD }, host)).status, 200);

    const left = await db
      .selectFrom('invitation')
      .innerJoin('user', 'user.id', 'invitation.userId')
      .select(['invitation.invitedBy', 'user.username'])
      .where('user.username', '=', 'guest')
      .executeTakeFirstOrThrow();
    assert.deepEqual(left, { invitedBy: null, username: 'guest' });
    assert.equal(
      ((await (await call('GET', 'account/export', await readCookie(guest))).json()) as UnknownAny)
        .invitedBy,
      null,
    );
  });

  test('an administrator cannot delete their own account', async () => {
    await signUp(url, 'Boss');
    await db.updateTable('user').set({ role: 'admin' }).where('username', '=', 'boss').execute();
    const cookie = await signIn('boss');

    const response = await auth('delete-user', { password: PASSWORD }, cookie);

    assert.equal(response.status, 403);
    assert.equal(((await response.json()) as UnknownAny).code, 'ADMINS_CANNOT_BE_DELETED');
    assert.ok(await isSignedIn(cookie));
  });
});
