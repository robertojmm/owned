import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, test } from 'node:test';
import type { NestApplication } from '@nestjs/core';

import type { UnknownAny } from '@owned/custom-types';
import { BookReviewsResponseSchema } from '@owned/reading-infrastructure';
import { DiscoveryResponseSchema } from '@owned/social-infrastructure';

import { signUp, startTestApp } from './test-support/test-app.js';

const WORKS = [
  { isbn: '9788466356961', bookId: 'OL893461W', title: 'Dune Messiah' },
  { isbn: '9788497596671', bookId: 'OL893415W', title: 'Dune' },
  { isbn: '9780141439518', bookId: 'OL66554W', title: 'Pride and Prejudice' },
  { isbn: '9780141182803', bookId: 'OL1168007W', title: 'Mrs Dalloway' },
  { isbn: '9780140449136', bookId: 'OL12345W', title: 'Crime and Punishment' },
];

describe('Discovering readers and helpful reviews', () => {
  let app: NestApplication;
  let url: string;
  let ana: string;
  let sara: string;
  let marta: string;
  let leo: string;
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

  async function rate(cookie: string, bookId: string, rating: number) {
    await ok('POST', 'collection/owned-books', cookie, { bookId });
    await ok('PUT', `reading/books/${bookId}/readings/${randomUUID()}`, cookie, {
      isFinished: true,
    });
    await ok('PUT', `reading/books/${bookId}/rating`, cookie, { rating });
  }

  const makePublic = async (cookie: string) => {
    const { avatar } = await ok('GET', 'reading/profile', cookie);
    await ok('PUT', 'reading/profile', cookie, { avatar, isPublic: true });
  };

  const discover = async (cookie: string) =>
    DiscoveryResponseSchema.validate(await ok('GET', 'social/discover', cookie));

  const reviewsOf = async (cookie: string, bookId: string) =>
    BookReviewsResponseSchema.validate(await ok('GET', `reading/books/${bookId}/reviews`, cookie));

  before(async () => {
    const started = await startTestApp();
    ({ app, url } = started);

    for (const { isbn, bookId, title } of WORKS) {
      started.metadataProvider.editions.set(isbn, {
        book: { source: { provider: 'open-library', bookId }, title, authors: ['Someone'] },
        edition: { title },
      });
    }
    ana = await signUp(url, 'ana');
    sara = await signUp(url, 'sara');
    marta = await signUp(url, 'marta');
    leo = await signUp(url, 'leo');

    for (const { isbn } of WORKS) {
      ids.push((await ok('GET', `catalog/editions/${isbn}`, ana)).book.id);
    }
    await makePublic(sara);
    await makePublic(marta);
    await makePublic(leo);
  });

  after(() => app?.close());

  test('suggests readers who rate alike, and the books they and the followed loved', async () => {
    const [messiah, dune, pride, dalloway, crime] = ids;

    for (const [bookId, rating] of [
      [messiah, 5],
      [dune, 4],
      [pride, 2],
    ] as const) {
      await rate(ana, bookId, rating);
      await rate(sara, bookId, rating);
      await rate(leo, bookId, 6 - rating);
    }
    await rate(sara, dalloway, 5);
    await rate(leo, crime, 5);
    await rate(marta, crime, 4);

    assert.deepEqual(await discover(ana), {
      similar: [
        {
          reader: (await discover(ana)).similar[0].reader,
          percent: 100,
          commonCount: 3,
        },
      ],
      recommendations: [
        {
          book: { id: dalloway, title: 'Mrs Dalloway', authors: ['Someone'] },
          raters: [(await discover(ana)).similar[0].reader],
          raterCount: 1,
          average: 5,
        },
      ],
    });
    assert.equal((await discover(ana)).similar[0].reader.username, 'sara');

    await ok('PUT', 'social/readers/marta/follow', ana);
    const after = await discover(ana);
    assert.deepEqual(
      after.recommendations.map(({ book }) => book.title),
      ['Mrs Dalloway', 'Crime and Punishment'],
    );

    await ok('POST', 'collection/wanted-books', ana, { bookId: dalloway });
    assert.deepEqual(
      (await discover(ana)).recommendations.map(({ book }) => book.title),
      ['Crime and Punishment'],
    );
  });

  test('counts who found a review helpful, puts the most helpful first, and never the author', async () => {
    const [messiah] = ids;
    await ok('PUT', `reading/books/${messiah}/review`, sara, {
      text: 'Lovely',
      hasSpoilers: false,
    });
    await ok('PUT', `reading/books/${messiah}/review`, leo, { text: 'Dull', hasSpoilers: false });

    const before = await reviewsOf(ana, messiah);
    assert.deepEqual(
      before.reviews.map(({ text }) => text),
      ['Dull', 'Lovely'],
    );
    const lovely = before.reviews[1];
    assert.deepEqual([lovely.helpfulCount, lovely.isHelpful], [0, false]);

    assert.equal((await call('PUT', `reading/reviews/${lovely.id}/helpful`, ana)).status, 204);
    assert.equal((await call('PUT', `reading/reviews/${lovely.id}/helpful`, ana)).status, 204);
    assert.equal((await call('PUT', `reading/reviews/${lovely.id}/helpful`, sara)).status, 422);
    assert.equal((await call('PUT', `reading/reviews/${randomUUID()}/helpful`, ana)).status, 404);

    const afterVote = await reviewsOf(ana, messiah);
    assert.deepEqual(
      afterVote.reviews.map(({ text, helpfulCount, isHelpful }) => [text, helpfulCount, isHelpful]),
      [
        ['Lovely', 1, true],
        ['Dull', 0, false],
      ],
    );
    assert.equal((await reviewsOf(sara, messiah)).ownHelpfulCount, 1);

    await ok('DELETE', `reading/reviews/${lovely.id}/helpful`, ana);
    assert.equal((await reviewsOf(sara, messiah)).ownHelpfulCount, 0);
  });
});
