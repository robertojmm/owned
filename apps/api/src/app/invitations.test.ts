import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import type { NestApplication } from '@nestjs/core';
import type { Kysely } from 'kysely';

import type { UnknownAny } from '@owned/custom-types';
import type { Database } from '@owned/database';

import {
  CRON_SECRET,
  invite,
  readCookie,
  signInAsAdmin,
  signUp,
  signUpWithInvitation,
  startTestApp,
} from './test-support/test-app.js';

describe('Invitations API', () => {
  let app: NestApplication;
  let db: Kysely<Database>;
  let url: string;

  async function call(method: string, path: string, cookie?: string, body?: object) {
    const response = await fetch(`${url}/api/v1/${path}`, {
      method,
      headers: {
        ...(cookie && { cookie }),
        ...(body && { 'content-type': 'application/json' }),
      },
      body: body && JSON.stringify(body),
    });
    const text = await response.text();

    return { status: response.status, body: (text ? JSON.parse(text) : null) as UnknownAny };
  }

  const check = async (code: string) =>
    (await call('POST', 'invitations/check', '', { code })).body;
  const join = (code: string, username: string, password = 'Password1234!') =>
    signUpWithInvitation(url, { code, username, password });

  before(async () => {
    ({ app, db, url } = await startTestApp());
  });

  after(() => app?.close());

  test('a reader makes an invitation that creates one account, and then is closed', async () => {
    const ana = await signUp(url, 'ana');
    const { status, body } = await call('POST', 'invitations', ana);

    assert.equal(status, 201);
    assert.match(body.code, /^[A-Za-z0-9_-]{32}$/);
    assert.ok(new Date(body.expiresAt).getTime() > Date.now() + 6 * 24 * 60 * 60 * 1000);
    assert.deepEqual(await check(body.code), { isOpen: true });

    const joined = await join(body.code, 'friend_of_ana');
    assert.equal(joined.status, 201);
    assert.ok(await readCookie(joined));
    assert.deepEqual(await check(body.code), { isOpen: false });
    assert.equal((await join(body.code, 'another_one')).status, 409);

    const row = await db
      .selectFrom('invitation')
      .innerJoin('user as inviter', 'inviter.id', 'invitation.invitedBy')
      .innerJoin('user as invited', 'invited.id', 'invitation.userId')
      .select(['inviter.username as inviter', 'invited.username as invited', 'codeHash'])
      .where('inviter.username', '=', 'ana')
      .executeTakeFirstOrThrow();
    assert.deepEqual([row.inviter, row.invited], ['ana', 'friend_of_ana']);
    assert.notEqual(row.codeHash, body.code);
  });

  test('a reader can have 3 invitations waiting; the admin, as many as they want', async () => {
    const lucas = await signUp(url, 'lucas');

    for (let index = 0; index < 3; index++) {
      assert.equal((await call('POST', 'invitations', lucas)).status, 201);
    }

    const refused = await call('POST', 'invitations', lucas);
    assert.equal(refused.status, 409);
    assert.equal(refused.body.error, 'TooManyInvitationsException');
    assert.deepEqual((await call('GET', 'invitations/allowance', lucas)).body, {
      waitingCount: 3,
      maxWaiting: 3,
    });

    const admin = await signInAsAdmin(url);
    for (let index = 0; index < 4; index++) {
      await invite(url);
    }
    assert.equal((await call('GET', 'invitations/allowance', admin)).body.maxWaiting, null);
  });

  test('a mistake in the form does not use up the invitation', async () => {
    const code = await invite(url);

    assert.equal((await join(code, 'short_pass', 'short')).status, 422);
    assert.equal((await join(code, 'ana')).status, 409);
    assert.equal((await join(code, 'bad.name')).status, 422);
    assert.deepEqual(await check(code), { isOpen: true });
    assert.equal((await join(code, 'patient')).status, 201);
  });

  test('two people cannot use the same invitation at once', async () => {
    const code = await invite(url);

    const statuses = await Promise.all([join(code, 'first_one'), join(code, 'second_one')]).then(
      responses => responses.map(response => response.status).sort(),
    );

    assert.deepEqual(statuses, [201, 409]);
  });

  test('an unknown or malformed invitation is turned down', async () => {
    assert.deepEqual(await check('b'.repeat(32)), { isOpen: false });
    assert.deepEqual(await check('not a code'), { isOpen: false });
    assert.equal((await join('b'.repeat(32), 'nobody')).status, 409);
    assert.equal((await join('not a code', 'nobody')).status, 409);
  });

  test('only signed-in readers can invite, and not from a demo', async () => {
    assert.equal((await call('POST', 'invitations')).status, 401);

    const demo = await fetch(`${url}/api/v1/demo`, { method: 'POST' });
    assert.equal(demo.status, 201, 'the demo still opens without an invitation');

    const { status, body } = await call('POST', 'invitations', await readCookie(demo));
    assert.equal(status, 403);
    assert.equal(body.error, 'NOT_IN_DEMO');
  });

  test('the daily cron deletes the invitations that expired unused, and keeps the used ones', async () => {
    const expired = await invite(url);
    const used = await invite(url);
    await join(used, 'on_time');
    await db
      .updateTable('invitation')
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where('userId', 'is', null)
      .execute();

    assert.deepEqual(await check(expired), { isOpen: false });
    assert.equal((await join(expired, 'too_late')).status, 409);

    const cron = await fetch(`${url}/api/v1/cron/daily`, {
      headers: { authorization: `Bearer ${CRON_SECRET}` },
    });
    assert.equal(cron.status, 204);

    const left = await db.selectFrom('invitation').select('userId').execute();
    assert.ok(left.length > 0);
    assert.ok(left.every(({ userId }) => userId !== null));
  });
});
