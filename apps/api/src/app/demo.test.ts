import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import type { NestApplication } from '@nestjs/core';
import { type Kysely, sql } from 'kysely';

import { DemoResponseSchema } from '@owned/account-infrastructure';
import type { UnknownAny } from '@owned/custom-types';
import type { Database } from '@owned/database';

import { CRON_SECRET, signUp, startTestApp } from './test-support/test-app.js';

const DUNE_ISBN = '9788466363402';

describe('Demo accounts API', () => {
  let app: NestApplication;
  let url: string;
  let db: Kysely<Database>;
  let ip = 0;
  const nextIp = () => `10.1.0.${++ip}`;

  async function call(method: string, path: string, cookie: string, body?: object) {
    const response = await fetch(`${url}/api/v1/${path}`, {
      method,
      headers: {
        cookie,
        'x-real-ip': nextIp(),
        ...(body && { 'content-type': 'application/json' }),
      },
      body: body && JSON.stringify(body),
    });
    const text = await response.text();

    return { status: response.status, body: (text ? JSON.parse(text) : null) as UnknownAny };
  }

  async function startDemo(address = nextIp()) {
    const response = await fetch(`${url}/api/v1/demo`, {
      method: 'POST',
      headers: { 'x-real-ip': address },
    });
    const cookies = response.headers.getSetCookie().map(cookie => cookie.split(';')[0]);

    return { status: response.status, body: await response.json(), cookie: cookies.join('; ') };
  }

  before(async () => {
    ({ app, url, db } = await startTestApp());
  });

  after(() => app?.close());

  test('opens a signed-in demo account full of books, without asking anybody', async () => {
    const demo = await startDemo();

    assert.equal(demo.status, 201);
    const { expiresAt } = DemoResponseSchema.validate(demo.body);
    assert.ok(Date.parse(expiresAt) - Date.now() > 23 * 60 * 60 * 1000);

    const session = await fetch(`${url}/api/auth/get-session`, {
      headers: { cookie: demo.cookie },
    });
    const { user } = (await session.json()) as UnknownAny;
    assert.equal(user.role, 'demo');
    assert.match(user.username, /^demo_[0-9a-f]{10}$/);

    const owned = await call('GET', 'collection/owned-books', demo.cookie);
    const wanted = await call('GET', 'collection/wanted-books', demo.cookie);
    assert.equal(owned.body.length, 24);
    assert.equal(wanted.body.length, 6);

    const pulled = await call('GET', 'sync/pull', demo.cookie);
    assert.equal(pulled.body.entries.length, 30);
    assert.ok(pulled.body.readings.length > 30);

    const year = await call(
      'GET',
      `readers/${user.username}/years/${new Date().getFullYear()}`,
      demo.cookie,
    );
    assert.equal(year.status, 200);
  });

  test('keeps a demo away from what others would see', async () => {
    const { cookie } = await startDemo();
    const [book] = (await call('GET', 'collection/owned-books', cookie)).body;
    const { avatar } = (await call('GET', 'reading/profile', cookie)).body;

    assert.equal(
      (await call('PUT', 'reading/profile', cookie, { avatar, isPublic: true })).status,
      403,
    );
    assert.equal(
      (await call('PUT', 'reading/profile', cookie, { avatar, isPublic: false })).status,
      200,
    );
    assert.equal(
      (
        await call('PUT', `reading/books/${book.bookId}/review`, cookie, {
          text: 'Muy bueno',
          hasSpoilers: false,
        })
      ).status,
      403,
    );
    assert.equal((await call('POST', 'collection/wish-list-share', cookie)).status, 403);
    assert.equal((await call('POST', 'account/recovery-code', cookie)).status, 403);
  });

  test('leaves the ratings of demos out of what others see of a book', async () => {
    const { cookie } = await startDemo();
    const reader = await signUp(url, 'reader');
    const { bookId } = (await call('GET', 'collection/owned-books', cookie)).body.find(
      ({ entries }: { entries: { isbn?: string }[] }) =>
        entries.some(({ isbn }) => isbn === DUNE_ISBN),
    );

    const seenByDemo = await call('GET', `reading/books/${bookId}/stats`, cookie);
    const seenByReader = await call('GET', `reading/books/${bookId}/stats`, reader);

    assert.equal(seenByDemo.body.ratingCount, 1);
    assert.equal(seenByReader.body.ratingCount, 0);
    assert.equal(seenByReader.body.readCount, 0);
  });

  test('lets few demos be opened from the same place', async () => {
    const address = '10.9.9.9';

    for (let index = 0; index < 5; index++) {
      assert.equal((await startDemo(address)).status, 201);
    }
    assert.equal((await startDemo(address)).status, 429);
  });

  test('removes the demos a day old, with everything in them, once a day', async () => {
    const { cookie } = await startDemo();
    const session = await fetch(`${url}/api/auth/get-session`, { headers: { cookie } });
    const { user } = (await session.json()) as UnknownAny;
    const reader = await signUp(url, 'keeper');
    const kept = await call('GET', 'reading/profile', reader);

    await db
      .updateTable('user')
      .set({ createdAt: sql`now() - interval '25 hours'` })
      .where('id', '=', user.id)
      .execute();
    const cron = await fetch(`${url}/api/v1/cron/daily`, {
      headers: { authorization: `Bearer ${CRON_SECRET}` },
    });

    assert.equal(cron.status, 204);
    assert.equal(
      await db.selectFrom('user').select('id').where('id', '=', user.id).executeTakeFirst(),
      undefined,
    );
    for (const table of ['ownedBook', 'wantedBook', 'reading', 'rating', 'syncEntry'] as const) {
      const rows = await db
        .selectFrom(table)
        .select('userId')
        .where('userId', '=', user.id)
        .execute();
      assert.deepEqual(rows, [], table);
    }
    assert.equal((await call('GET', 'reading/profile', reader)).status, kept.status);
  });
});
