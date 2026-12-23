import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, test } from 'node:test';
import type { NestApplication } from '@nestjs/core';
import { type Kysely, sql } from 'kysely';

import type { UnknownAny } from '@owned/custom-types';
import type { Database } from '@owned/database';
import {
  ActivityPageResponseSchema,
  FollowStatusResponseSchema,
  FollowsResponseSchema,
  RecentActivityResponseSchema,
} from '@owned/social-infrastructure';

import { signUp, startTestApp } from './test-support/test-app.js';

const WORKS = [
  { isbn: '9788466356961', bookId: 'OL893461W', title: 'Dune Messiah' },
  { isbn: '9788497596671', bookId: 'OL893415W', title: 'Dune' },
  { isbn: '9780141439518', bookId: 'OL66554W', title: 'Pride and Prejudice' },
];

describe('Following readers and their activity', () => {
  let app: NestApplication;
  let url: string;
  let db: Kysely<Database>;
  let ana: string;
  let marta: string;
  let lucas: string;
  let sara: string;
  const ids: string[] = [];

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

  const setPublic = async (cookie: string, isPublic: boolean) => {
    const { avatar } = await ok('GET', 'reading/profile', cookie);
    await ok('PUT', 'reading/profile', cookie, { avatar, isPublic });
  };

  const followed = async (cookie: string, before?: string) =>
    ActivityPageResponseSchema.validate(
      await ok('GET', `social/activity/followed${before ? `?before=${before}` : ''}`, cookie),
    );

  const recent = async (cookie: string) =>
    RecentActivityResponseSchema.validate(await ok('GET', 'social/activity/recent', cookie));

  before(async () => {
    const started = await startTestApp();
    ({ app, url, db } = started);

    for (const { isbn, bookId, title } of WORKS) {
      started.metadataProvider.editions.set(isbn, {
        book: { source: { provider: 'open-library', bookId }, title, authors: ['Someone'] },
        edition: { title },
      });
    }
    ana = await signUp(url, 'ana');
    marta = await signUp(url, 'marta');
    lucas = await signUp(url, 'lucas');
    sara = await signUp(url, 'sara');

    for (const { isbn } of WORKS) {
      ids.push((await ok('GET', `catalog/editions/${isbn}`, ana)).book.id);
    }
    await setPublic(marta, true);
    await setPublic(sara, true);
  });

  after(() => app?.close());

  test('follows only public readers, never oneself, and tells the figures', async () => {
    assert.equal((await call('PUT', 'social/readers/marta/follow', ana)).status, 204);
    assert.equal((await call('PUT', 'social/readers/marta/follow', ana)).status, 204);
    assert.equal((await call('PUT', 'social/readers/lucas/follow', ana)).status, 404);
    assert.equal((await call('PUT', 'social/readers/nobody/follow', ana)).status, 404);
    assert.equal((await call('PUT', 'social/readers/marta/follow', marta)).status, 422);
    await ok('PUT', 'social/readers/marta/follow', lucas);

    const status = FollowStatusResponseSchema.validate(
      await ok('GET', 'social/readers/marta/follow', ana),
    );
    assert.deepEqual(status, {
      followerCount: 2,
      followingCount: 0,
      isFollowing: true,
      isOwn: false,
    });
    assert.equal((await call('GET', 'social/readers/lucas/follow', ana)).status, 404);
    assert.equal((await ok('GET', 'social/readers/lucas/follow', lucas)).isOwn, true);

    const { followers } = FollowsResponseSchema.validate(await ok('GET', 'social/follows', marta));
    assert.deepEqual(followers, { shown: [], hiddenCount: 2 });
    const { following } = FollowsResponseSchema.validate(await ok('GET', 'social/follows', ana));
    assert.deepEqual(
      following.shown.map(({ username }) => username),
      ['marta'],
    );
  });

  test('shows what the followed readers start, finish, rate and review, newest first', async () => {
    const [messiah, dune] = ids;
    await ok('POST', 'collection/owned-books', marta, { bookId: messiah });
    await ok('PUT', `reading/books/${messiah}/readings/${randomUUID()}`, marta, {
      isFinished: true,
      finishedOn: '2020-01-01',
    });
    await ok('PUT', `reading/books/${messiah}/rating`, marta, { rating: 5 });
    await ok('PUT', `reading/books/${messiah}/review`, marta, {
      text: 'Better than the first one',
      hasSpoilers: false,
    });
    await ok('POST', 'collection/owned-books', marta, { bookId: dune });
    await ok('PUT', `reading/books/${dune}/readings/${randomUUID()}`, marta, { isFinished: false });

    const { items, nextBefore } = await followed(ana);

    assert.equal(nextBefore, undefined);
    assert.deepEqual(
      items.map(({ reader, book, status, rating, review }) => ({
        who: reader.username,
        title: book.title,
        status,
        rating,
        review: review?.text,
      })),
      [
        { who: 'marta', title: 'Dune', status: 'reading', rating: undefined, review: undefined },
        {
          who: 'marta',
          title: 'Dune Messiah',
          status: 'finished',
          rating: 5,
          review: 'Better than the first one',
        },
      ],
    );
    assert.ok(Date.now() - Date.parse(items[1].at) < 60_000, 'when it was written down');
    assert.deepEqual((await followed(lucas)).items.length, 2);
    assert.deepEqual((await followed(sara)).items, []);
  });

  test('tells how much of a book the followed readers have read', async () => {
    const dune = ids[1];
    const histories = await ok('GET', 'reading/books', marta);
    const id = histories.find(({ bookId }: { bookId: string }) => bookId === dune).readings[0].id;
    const path = `reading/books/${dune}/readings/${id}`;

    const saved = await ok('PUT', path, marta, { isFinished: false, page: 133, pages: 400 });
    assert.deepEqual(
      { page: saved.readings[0].page, pages: saved.readings[0].pages },
      { page: 133, pages: 400 },
    );
    const [item] = (await followed(ana)).items;
    assert.deepEqual(
      { title: item.book.title, percent: item.percent },
      { title: 'Dune', percent: 33 },
    );

    assert.equal(
      (await call('PUT', path, marta, { isFinished: false, page: 401, pages: 400 })).status,
      422,
    );
    assert.equal((await call('PUT', path, marta, { isFinished: false, page: 10 })).status, 422);
    assert.equal(
      (await call('PUT', path, marta, { isFinished: true, page: 10, pages: 400 })).status,
      422,
    );
    assert.equal(
      (await call('PUT', path, marta, { isFinished: false, page: 0, pages: 0 })).status,
      400,
    );
  });

  test('keeps what a reader did when nothing changed, and leaves out old or hidden things', async () => {
    const [messiah] = ids;
    const before = (await followed(ana)).items.find(({ book }) => book.id === messiah)?.at;
    assert.ok(before);

    await ok('PUT', `reading/books/${messiah}/rating`, marta, { rating: 5 });
    assert.equal(
      (await followed(ana)).items.find(({ book }) => book.id === messiah)?.at,
      before,
      'the same rating again is not news',
    );

    await db.updateTable('reading').set({ updatedAt: sql`now() - interval '100 days'` }).execute();
    await db.updateTable('rating').set({ updatedAt: sql`now() - interval '100 days'` }).execute();
    await db.updateTable('review').set({ updatedAt: sql`now() - interval '100 days'` }).execute();
    assert.deepEqual((await followed(ana)).items, []);
  });

  test('shows the movement of public readers one does not follow, and hides private ones', async () => {
    const [, , pride] = ids;
    await ok('POST', 'collection/owned-books', sara, { bookId: pride });
    await ok('PUT', `reading/books/${pride}/readings/${randomUUID()}`, sara, { isFinished: true });

    assert.deepEqual(
      (await recent(ana)).map(({ reader }) => reader.username),
      ['sara'],
    );
    assert.deepEqual(
      (await recent(lucas)).map(({ reader }) => reader.username),
      ['sara'],
    );
    assert.deepEqual(await recent(sara), []);

    await setPublic(sara, false);
    assert.deepEqual(await recent(ana), []);
  });

  test('stops following, even a reader who went private', async () => {
    await setPublic(marta, false);
    assert.deepEqual((await followed(ana)).items, []);

    assert.equal((await call('DELETE', 'social/readers/marta/follow', ana)).status, 204);
    const { following } = FollowsResponseSchema.validate(await ok('GET', 'social/follows', ana));
    assert.deepEqual(following, { shown: [], hiddenCount: 0 });
  });
});
