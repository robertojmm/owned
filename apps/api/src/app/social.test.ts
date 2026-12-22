import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, test } from 'node:test';
import type { NestApplication } from '@nestjs/core';

import type { UnknownAny } from '@owned/custom-types';
import {
  BookReadersResponseSchema,
  BookReviewsResponseSchema,
  PublicProfileResponseSchema,
} from '@owned/reading-infrastructure';

import { signUp, startTestApp } from './test-support/test-app.js';

const WORKS = [
  { isbn: '9788466356961', bookId: 'OL893461W', title: 'Dune Messiah' },
  { isbn: '9788497596671', bookId: 'OL893415W', title: 'Dune' },
  { isbn: '9780141439518', bookId: 'OL66554W', title: 'Pride and Prejudice' },
  { isbn: '9780141182803', bookId: 'OL1168007W', title: 'Mrs Dalloway' },
];

describe('Readers, reviews and affinity API', () => {
  let app: NestApplication;
  let url: string;
  let ana: string;
  let bea: string;
  let carl: string;
  let dani: string;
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

  async function read(cookie: string, bookId: string, rating?: number, isFinished = true) {
    await ok('POST', 'collection/owned-books', cookie, { bookId });
    const reading = randomUUID();
    await ok('PUT', `reading/books/${bookId}/readings/${reading}`, cookie, { isFinished });

    if (rating) {
      await ok('PUT', `reading/books/${bookId}/rating`, cookie, { rating });
    }

    return reading;
  }

  const makePublic = async (cookie: string) => {
    const { avatar } = await ok('GET', 'reading/profile', cookie);
    await ok('PUT', 'reading/profile', cookie, { avatar, isPublic: true });
  };

  const readersOf = async (cookie: string, bookId: string) =>
    BookReadersResponseSchema.validate(await ok('GET', `reading/books/${bookId}/readers`, cookie));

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
    ana = await signUp(url, 'AnaReads');
    bea = await signUp(url, 'bea');
    carl = await signUp(url, 'carl');
    dani = await signUp(url, 'dani');

    for (const { isbn } of WORKS) {
      ids.push((await ok('GET', `catalog/editions/${isbn}`, ana)).book.id);
    }
    await makePublic(ana);
    await makePublic(bea);
  });

  after(() => app?.close());

  test('is only for signed-in users', async () => {
    for (const [method, path] of [
      ['GET', `reading/books/${randomUUID()}/readers`],
      ['GET', `reading/books/${randomUUID()}/reviews`],
      ['PUT', `reading/books/${randomUUID()}/review`],
      ['DELETE', `reading/books/${randomUUID()}/review`],
    ]) {
      assert.equal((await call(method, path, '')).status, 401, `${method} ${path}`);
    }
  });

  test('names the readers of a book who have a public profile, but never whoever asks', async () => {
    const [messiah = ''] = ids;
    await read(ana, messiah, 5);
    await read(bea, messiah, undefined, false);
    await read(carl, messiah, 2);

    const seen = await readersOf(dani, messiah);
    assert.deepEqual(
      seen.read.map(({ username, name, rating }) => ({ username, name, rating })),
      [{ username: 'anareads', name: 'AnaReads', rating: 5 }],
    );
    assert.deepEqual(
      seen.reading.map(({ username }) => username),
      ['bea'],
    );
    assert.equal(seen.readCount, 1);
    assert.equal(seen.readingCount, 1);
    assert.ok(seen.read[0]?.avatar.seed);

    const own = await readersOf(ana, messiah);
    assert.deepEqual(own.read, []);
    assert.equal(own.readingCount, 1);
  });

  test('a book added by hand has no readers for anybody else', async () => {
    const { id } = await ok('POST', 'catalog/books', ana, { title: 'My diary', authors: ['Ana'] });

    assert.equal((await call('GET', `reading/books/${id}/readers`, dani)).status, 404);
    assert.equal((await call('GET', `reading/books/${id}/reviews`, dani)).status, 404);
    assert.deepEqual((await readersOf(ana, id)).read, []);
  });

  test('a review is signed only by readers with a public profile', async () => {
    const [messiah = ''] = ids;
    const anaReview = { text: '  Mejor que la primera.\n\n\n\nY el final…  ', hasSpoilers: true };

    assert.deepEqual(await ok('PUT', `reading/books/${messiah}/review`, ana, anaReview), {
      text: 'Mejor que la primera.\n\nY el final…',
      hasSpoilers: true,
    });
    await ok('PUT', `reading/books/${messiah}/review`, carl, {
      text: 'Lenta.',
      hasSpoilers: false,
    });

    const { own, reviews } = await reviewsOf(dani, messiah);
    assert.equal(own, undefined);
    assert.deepEqual(
      reviews.map(({ author, rating, text, hasSpoilers }) => ({
        author: author?.name,
        rating,
        text,
        hasSpoilers,
      })),
      [
        { author: undefined, rating: 2, text: 'Lenta.', hasSpoilers: false },
        {
          author: 'AnaReads',
          rating: 5,
          text: 'Mejor que la primera.\n\nY el final…',
          hasSpoilers: true,
        },
      ],
    );

    const anas = await reviewsOf(ana, messiah);
    assert.deepEqual(anas.own, { text: 'Mejor que la primera.\n\nY el final…', hasSpoilers: true });
    assert.deepEqual(
      anas.reviews.map(({ text }) => text),
      ['Lenta.'],
    );

    const profile = PublicProfileResponseSchema.validate(await ok('GET', 'readers/anareads', dani));
    assert.deepEqual(profile.read.find(({ bookId }) => bookId === messiah)?.review, {
      text: 'Mejor que la primera.\n\nY el final…',
      hasSpoilers: true,
    });
  });

  test('only a book that has been read can be reviewed, with some text', async () => {
    const [messiah = ''] = ids;
    const review = (cookie: string, body: object) =>
      call('PUT', `reading/books/${messiah}/review`, cookie, body);

    assert.equal((await review(bea, { text: 'Voy por la mitad', hasSpoilers: false })).status, 422);
    assert.equal((await review(dani, { text: 'No lo tengo', hasSpoilers: false })).status, 409);
    assert.equal((await review(ana, { text: ' \n ', hasSpoilers: false })).status, 422);
    assert.equal((await review(ana, { text: 'x'.repeat(1001), hasSpoilers: false })).status, 422);
    assert.equal((await review(ana, { text: 'Sin casilla' })).status, 400);
  });

  test('a review goes away with its last finished reading, or when it is removed', async () => {
    const [, dune = ''] = ids;
    const reading = await read(bea, dune, 4);
    await ok('PUT', `reading/books/${dune}/review`, bea, {
      text: 'Un clásico.',
      hasSpoilers: false,
    });
    assert.equal((await reviewsOf(dani, dune)).reviews.length, 1);

    await ok('DELETE', `reading/books/${dune}/readings/${reading}`, bea);
    assert.deepEqual((await reviewsOf(dani, dune)).reviews, []);
    assert.equal((await reviewsOf(bea, dune)).own, undefined);

    await ok('DELETE', `reading/books/${ids[0]}/review`, carl);
    assert.deepEqual(
      (await reviewsOf(dani, ids[0] ?? '')).reviews.map(({ text }) => text),
      ['Mejor que la primera.\n\nY el final…'],
    );
  });

  test('tells how much two readers agree, once they have rated three books in common', async () => {
    const [messiah = '', dune = '', pride = '', dalloway = ''] = ids;
    await read(ana, dune, 4);
    await read(ana, pride, 1);
    await read(dani, messiah, 5);
    await read(dani, dune, 4);

    const profileFor = async (cookie: string) =>
      PublicProfileResponseSchema.validate(await ok('GET', 'readers/anareads', cookie));
    assert.equal((await profileFor(dani)).affinity, undefined);

    await read(dani, pride, 5);
    await read(dani, dalloway, 3);

    assert.deepEqual((await profileFor(dani)).affinity, {
      percent: 67,
      commonCount: 3,
      agreed: [
        { bookId: dune, title: 'Dune', theirs: 4, mine: 4 },
        { bookId: messiah, title: 'Dune Messiah', theirs: 5, mine: 5 },
      ],
      disagreed: [{ bookId: pride, title: 'Pride and Prejudice', theirs: 1, mine: 5 }],
    });
    assert.equal((await profileFor(ana)).affinity, undefined);
  });
});
