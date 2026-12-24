import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import type { NestApplication } from '@nestjs/core';
import { type Kysely, sql } from 'kysely';

import type { UnknownAny } from '@owned/custom-types';
import type { Database } from '@owned/database';

import { callAuth, readCookie, signUp, startTestApp } from './test-support/test-app.js';

const ISBN = '9788466356961';
const PASSWORD = 'Password1234!';

describe('Reviewers and suggestions API', () => {
  let app: NestApplication;
  let url: string;
  let db: Kysely<Database>;
  let admin: string;
  let ana: string;
  let lola: string;
  let dune: string;

  async function call(method: string, path: string, cookie: string, body?: object) {
    const response = await fetch(`${url}/api/v1/${path}`, {
      method,
      headers: { cookie, ...(body && { 'content-type': 'application/json' }) },
      body: body && JSON.stringify(body),
    });
    const text = await response.text();

    return { status: response.status, body: (text ? JSON.parse(text) : null) as UnknownAny };
  }

  async function ok(method: string, path: string, cookie: string, body?: object) {
    const answer = await call(method, path, cookie, body);
    assert.ok(answer.status < 300, `${method} ${path}: ${JSON.stringify(answer.body)}`);

    return answer.body;
  }

  const idOf = async (username: string) =>
    (
      await db
        .selectFrom('user')
        .select('id')
        .where('username', '=', username)
        .executeTakeFirstOrThrow()
    ).id;

  const signIn = async (username: string) =>
    readCookie(await callAuth(url, 'sign-in/username', { username, password: PASSWORD }));

  before(async () => {
    ({ app, url, db } = await startTestApp());

    await signUp(url, 'keeper');
    await db.updateTable('user').set({ role: 'admin' }).where('username', '=', 'keeper').execute();
    admin = await signIn('keeper');
    ana = await signUp(url, 'ana');
    lola = await signUp(url, 'lola');

    dune = (
      await ok('POST', 'catalog/books', admin, {
        title: 'Dune',
        authors: ['Frank Herbert'],
        edition: { isbn: ISBN },
      })
    ).id;
  });

  after(() => app?.close());

  test('lets an admin make a reviewer, who then curates the catalog but no more', async () => {
    assert.equal((await call('GET', 'admin/catalog', lola)).status, 403);
    assert.equal(
      (await call('PUT', `admin/readers/${await idOf('lola')}/reviewer`, lola)).status,
      403,
    );

    await ok('PUT', `admin/readers/${await idOf('lola')}/reviewer`, admin);
    lola = await signIn('lola');
    const readers = await ok('GET', 'admin/readers?q=lola', admin);
    assert.equal(readers.items[0].isReviewer, true);

    assert.equal((await call('GET', 'admin/catalog', lola)).status, 200);
    await ok('PUT', `admin/catalog/${dune}`, lola, { title: 'Dune', authors: ['Frank Herbert'] });
    assert.equal((await call('GET', 'admin/overview', lola)).status, 403);
    assert.equal((await call('GET', 'admin/reviews', lola)).status, 403);
    assert.equal((await call('GET', 'curation/review', ana)).status, 403);
  });

  test('takes a suggestion of a reader to the reviewers, who accept it with changes', async () => {
    assert.equal(
      (
        await call('POST', 'curation/suggestions', ana, {
          bookId: dune,
          book: { title: 'Dune', authors: ['Frank Herbert'] },
        })
      ).status,
      422,
    );

    const { id } = await ok('POST', 'curation/suggestions', ana, {
      bookId: dune,
      isbn: ISBN,
      edition: { title: 'Dune', subtitle: 'Edicion de lujo', publisher: 'Debolsillo' },
      comment: 'Lo pone en la portada',
    });
    const mine = await ok('GET', `curation/suggestions?bookId=${dune}`, ana);
    assert.deepEqual(mine[0].changes, {
      edition: { subtitle: 'Edicion de lujo', publisher: 'Debolsillo' },
    });
    assert.deepEqual(await ok('GET', `curation/suggestions?bookId=${dune}`, lola), []);

    assert.deepEqual(await ok('GET', 'curation/review/pending', lola), { count: 1 });
    const inbox = await ok('GET', 'notifications', lola);
    assert.equal(inbox.items[0].kind, 'suggestions');
    const review = await ok('GET', 'curation/review', lola);
    assert.equal(review.items[0].username, 'ana');
    assert.equal(review.items[0].comment, 'Lo pone en la portada');
    assert.equal(review.items[0].edition.current.subtitle, null);
    assert.equal(review.items[0].isStale, false);

    await ok('POST', `curation/review/${id}/accept`, lola, {
      edition: { title: 'Dune', subtitle: 'Edición de lujo', publisher: 'Debolsillo' },
    });
    assert.equal((await call('POST', `curation/review/${id}/accept`, lola, {})).status, 404);

    const book = await ok('GET', `admin/catalog/${dune}`, admin);
    assert.equal(book.editions[0].subtitle, 'Edición de lujo');
    assert.equal(book.editions[0].publisher, 'Debolsillo');
    assert.deepEqual(await ok('GET', `curation/suggestions?bookId=${dune}`, ana), []);
    const answer = (await ok('GET', 'notifications', ana)).items[0];
    assert.equal(answer.kind, 'suggestion-edited');
    assert.equal(answer.book.title, 'Dune');
    const overview = await ok('GET', 'admin/overview', admin);
    assert.equal(overview.latestActions[0].action, 'accept-suggestion');
  });

  test('lets a reviewer turn one down with a reason, and a reader withdraw their own', async () => {
    const first = await ok('POST', 'curation/suggestions', ana, {
      bookId: dune,
      book: { title: 'Duna', authors: ['Frank Herbert'] },
    });
    await ok('POST', `curation/review/${first.id}/reject`, lola, {
      reason: 'Es el título original',
    });
    const answer = (await ok('GET', 'notifications', ana)).items[0];
    assert.equal(answer.kind, 'suggestion-rejected');
    assert.equal(answer.explanation, 'Es el título original');
    assert.equal((await ok('GET', `admin/catalog/${dune}`, admin)).title, 'Dune');

    const second = await ok('POST', 'curation/suggestions', ana, {
      bookId: dune,
      book: { title: 'Dune', authors: ['Frank Herbert', 'Brian Herbert'] },
    });
    assert.equal((await call('DELETE', `curation/suggestions/${second.id}`, lola)).status, 404);
    await ok('DELETE', `curation/suggestions/${second.id}`, ana);
    assert.deepEqual(await ok('GET', 'curation/review/pending', lola), { count: 0 });
  });

  test('keeps demos from suggesting and from being reviewers', async () => {
    const response = await fetch(`${url}/api/v1/demo`, { method: 'POST' });
    const demo = await readCookie(response);
    const { user } = (await (
      await fetch(`${url}/api/auth/get-session`, { headers: { cookie: demo } })
    ).json()) as { user: { id: string } };

    assert.equal(
      (
        await call('POST', 'curation/suggestions', demo, {
          bookId: dune,
          book: { title: 'Duna', authors: ['Frank Herbert'] },
        })
      ).status,
      403,
    );
    assert.equal((await call('PUT', `admin/readers/${user.id}/reviewer`, admin)).status, 422);
  });

  test('takes the role back and signs the reviewer out', async () => {
    const lolaId = await idOf('lola');
    await ok('DELETE', `admin/readers/${lolaId}/reviewer`, admin);
    const sessions = await sql<{
      count: string;
    }>`select count(*) as count from session where user_id = ${lolaId}`.execute(db);
    assert.equal(Number(sessions.rows[0]?.count), 0);
    lola = await signIn('lola');
    assert.equal((await call('GET', 'curation/review', lola)).status, 403);
  });
});
