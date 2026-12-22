import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, test } from 'node:test';
import type { NestApplication } from '@nestjs/core';
import { type Kysely, sql } from 'kysely';

import type { UnknownAny } from '@owned/custom-types';
import type { Database } from '@owned/database';

import { callAuth, readCookie, signUp, startTestApp } from './test-support/test-app.js';

const PASSWORD = 'Password1234!';

describe('Admin panel API', () => {
  let app: NestApplication;
  let url: string;
  let db: Kysely<Database>;
  let admin: string;
  let reader: string;

  async function call(method: string, path: string, cookie: string, body?: object) {
    const response = await fetch(`${url}/api/v1/${path}`, {
      method,
      headers: { cookie, ...(body && { 'content-type': 'application/json' }) },
      body: body && JSON.stringify(body),
    });
    const text = await response.text();

    return { status: response.status, body: (text ? JSON.parse(text) : null) as UnknownAny };
  }

  const signIn = (username: string) =>
    callAuth(url, 'sign-in/username', { username, password: PASSWORD });

  const idOf = async (username: string) =>
    (
      await db
        .selectFrom('user')
        .select('id')
        .where('username', '=', username)
        .executeTakeFirstOrThrow()
    ).id;

  const sessionsOf = async (userId: string) =>
    Number(
      (
        await sql<{
          count: string;
        }>`select count(*) as count from session where user_id = ${userId}`.execute(db)
      ).rows[0]?.count,
    );

  before(async () => {
    ({ app, url, db } = await startTestApp());

    await signUp(url, 'warden');
    await db.updateTable('user').set({ role: 'admin' }).where('username', '=', 'warden').execute();
    admin = await readCookie(await signIn('warden'));
    reader = await signUp(url, 'marta');
  });

  after(() => app?.close());

  test('is only for administrators', async () => {
    for (const path of ['admin/overview', 'admin/readers', 'admin/reviews']) {
      assert.equal((await call('GET', path, '')).status, 401);
      assert.equal((await call('GET', path, reader)).status, 403);
    }
    assert.equal(
      (await call('POST', `admin/readers/${await idOf('warden')}/ban`, reader, {})).status,
      403,
    );
  });

  test('gives figures and lists readers by name, without showing their books', async () => {
    const { body: book } = await call('POST', 'catalog/books', reader, {
      title: 'My diary',
      authors: ['Marta'],
    });
    await call('POST', 'collection/owned-books', reader, { bookId: book.id });

    const overview = await call('GET', 'admin/overview', admin);
    assert.equal(overview.status, 200);
    assert.equal(overview.body.readerCount, 3);
    assert.equal(overview.body.signUps.length, 12);
    assert.equal(overview.body.signUps.at(-1).count, 3);
    assert.equal(overview.body.activeLastWeek, 2);

    const found = await call('GET', 'admin/readers?q=MAR', admin);
    assert.equal(found.body.total, 1);
    assert.equal(found.body.items[0].username, 'marta');
    assert.equal(found.body.items[0].ownedCount, 1);
    assert.equal(JSON.stringify(found.body).includes('My diary'), false);
    assert.equal((await call('GET', 'admin/readers?page=0', admin)).status, 400);
  });

  test('bans a reader, who cannot sign in until unbanned, and logs it', async () => {
    const martaId = await idOf('marta');
    const ban = await call('POST', `admin/readers/${martaId}/ban`, admin, { reason: 'Spam' });

    assert.equal(ban.status, 204);
    assert.equal(await sessionsOf(martaId), 0);
    assert.equal((await signIn('marta')).ok, false);

    const listed = await call('GET', 'admin/readers?q=marta', admin);
    assert.equal(listed.body.items[0].isBanned, true);
    assert.equal(listed.body.items[0].banReason, 'Spam');

    assert.equal((await call('DELETE', `admin/readers/${martaId}/ban`, admin)).status, 204);
    reader = await readCookie(await signIn('marta'));

    const { body } = await call('GET', 'admin/overview', admin);
    assert.deepEqual(
      body.latestActions.map(({ action, targetName, adminName }: UnknownAny) => ({
        action,
        targetName,
        adminName,
      })),
      [
        { action: 'unban', targetName: 'marta', adminName: 'warden' },
        { action: 'ban', targetName: 'marta', adminName: 'warden' },
      ],
    );
  });

  test('never acts on an administrator', async () => {
    const wardenId = await idOf('warden');

    assert.equal((await call('POST', `admin/readers/${wardenId}/ban`, admin, {})).status, 409);
    assert.equal(
      (await call('DELETE', `admin/readers/${wardenId}`, admin, { username: 'warden' })).status,
      409,
    );
  });

  test('takes down a review', async () => {
    const { body: book } = await call('POST', 'catalog/books', admin, {
      title: 'Poems',
      authors: ['Marta'],
    });
    await call('POST', 'collection/owned-books', reader, { bookId: book.id });
    await call('PUT', `reading/books/${book.id}/readings/${randomUUID()}`, reader, {
      isFinished: true,
    });
    const written = await call('PUT', `reading/books/${book.id}/review`, reader, {
      text: 'Lovely',
      hasSpoilers: false,
    });
    assert.equal(written.status, 200);

    const reviews = await call('GET', 'admin/reviews', admin);
    assert.equal(reviews.body.items[0].bookTitle, 'Poems');
    const martaId = await idOf('marta');

    const path = `admin/reviews/${martaId}/${book.id}`;
    assert.equal((await call('DELETE', path, admin, { reason: 'Insults' })).status, 204);
    assert.equal((await call('DELETE', path, admin, {})).status, 404);
    assert.equal((await call('GET', 'admin/reviews', admin)).body.total, 0);
  });

  test('deletes a reader only when their username is typed', async () => {
    const martaId = await idOf('marta');
    const path = `admin/readers/${martaId}`;

    assert.equal((await call('DELETE', path, admin, { username: 'mar' })).status, 422);
    assert.equal((await call('DELETE', path, admin, { username: 'Marta' })).status, 204);
    assert.equal(await sessionsOf(martaId), 0);
    assert.equal((await call('GET', 'admin/overview', admin)).body.readerCount, 2);
    assert.equal((await call('DELETE', path, admin, { username: 'marta' })).status, 404);
  });
});
