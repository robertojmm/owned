import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, beforeEach, describe, test } from 'node:test';
import type { NestApplication } from '@nestjs/core';
import type { Kysely } from 'kysely';

import type { UnknownAny } from '@owned/custom-types';
import type { Database } from '@owned/database';
import {
  ReadingHistoriesResponseSchema,
  ReadingHistoryResponseSchema,
  ReadingStatsResponseSchema,
} from '@owned/reading-infrastructure';

import { signUp, startTestApp } from './test-support/test-app.js';

const PAPERBACK = '9788466356961';
const HARDCOVER = '9788497596671';

describe('Reading API', () => {
  let app: NestApplication;
  let db: Kysely<Database>;
  let url: string;
  let reader: string;
  let stranger: string;
  let bookId: string;

  async function call(method: string, path: string, cookie: string, body?: object) {
    const response = await fetch(`${url}/api/v1/${path}`, {
      method,
      headers: { cookie, ...(body && { 'content-type': 'application/json' }) },
      body: body && JSON.stringify(body),
    });
    const text = await response.text();

    return { status: response.status, body: (text ? JSON.parse(text) : null) as UnknownAny };
  }

  async function own(cookie: string, isbn = PAPERBACK): Promise<string> {
    const { status, body } = await call('POST', 'collection/owned-books', cookie, { bookId, isbn });
    assert.equal(status, 201, JSON.stringify(body));

    return body.id;
  }

  const save = (cookie: string, reading: object, id: string = randomUUID(), book = bookId) =>
    call('PUT', `reading/books/${book}/readings/${id}`, cookie, reading);

  const rate = (cookie: string, rating: number, book = bookId) =>
    call('PUT', `reading/books/${book}/rating`, cookie, { rating });

  async function list(cookie: string) {
    const { status, body } = await call('GET', 'reading/books', cookie);
    assert.equal(status, 200, JSON.stringify(body));

    return ReadingHistoriesResponseSchema.validate(body);
  }

  async function stats(cookie: string) {
    const { status, body } = await call('GET', `reading/books/${bookId}/stats`, cookie);
    assert.equal(status, 200, JSON.stringify(body));

    return ReadingStatsResponseSchema.validate(body);
  }

  before(async () => {
    const started = await startTestApp();
    ({ app, db, url } = started);

    const book = {
      source: { provider: 'open-library', bookId: 'OL893461W' },
      title: 'Dune Messiah',
      authors: ['Frank Herbert'],
    };
    for (const isbn of [PAPERBACK, HARDCOVER]) {
      started.metadataProvider.editions.set(isbn, {
        book,
        edition: { title: 'El mesías de Dune' },
      });
    }
    reader = await signUp(url, 'reader');
    stranger = await signUp(url, 'stranger');
    for (const isbn of [PAPERBACK, HARDCOVER]) {
      bookId = (await call('GET', `catalog/editions/${isbn}`, reader)).body.book.id;
    }
  });

  beforeEach(async () => {
    for (const table of ['reading', 'rating', 'ownedBook'] as const) {
      await db.deleteFrom(table).execute();
    }
  });

  after(() => app?.close());

  test('is only for signed-in users', async () => {
    for (const [method, path] of [
      ['GET', 'reading/books'],
      ['GET', `reading/books/${bookId}/stats`],
      ['PUT', `reading/books/${bookId}/readings/${randomUUID()}`],
      ['DELETE', `reading/books/${bookId}/readings/${randomUUID()}`],
      ['PUT', `reading/books/${bookId}/rating`],
      ['DELETE', `reading/books/${bookId}/rating`],
    ]) {
      assert.equal((await call(method, path, '')).status, 401, `${method} ${path}`);
    }
  });

  test('goes from starting a book to finishing it, and reading it again', async () => {
    await own(reader);
    const first = randomUUID();
    const started = await save(reader, { isFinished: false, startedOn: '2025-01-31' }, first);
    assert.equal(started.status, 200, JSON.stringify(started.body));
    assert.equal(ReadingHistoryResponseSchema.validate(started.body).status, 'reading');

    const dates = { startedOn: '2025-01-31', finishedOn: '2025-03-30' };
    const finished = await save(reader, { isFinished: true, ...dates }, first);
    assert.deepEqual(finished.body, {
      bookId,
      status: 'read',
      readings: [{ id: first, isFinished: true, ...dates }],
    });

    const second = randomUUID();
    await save(reader, { isFinished: false }, second);
    assert.deepEqual(await list(reader), [
      {
        bookId,
        status: 'reading',
        readings: [
          { id: second, isFinished: false },
          { id: first, isFinished: true, ...dates },
        ],
      },
    ]);
    assert.equal((await save(reader, { isFinished: false })).status, 422);

    const path = `reading/books/${bookId}/readings/${second}`;
    assert.equal((await call('DELETE', path, reader)).status, 204);
    assert.equal((await list(reader))[0].status, 'read');
  });

  test('rejects impossible dates and ratings', async () => {
    await own(reader);

    for (const [reading, status] of [
      [{ isFinished: true, startedOn: '2025-02-02', finishedOn: '2025-02-01' }, 422],
      [{ isFinished: false, finishedOn: '2025-02-01' }, 422],
      [{ isFinished: true, finishedOn: '2025-02-30' }, 422],
      [{ isFinished: true, finishedOn: '2999-01-01' }, 422],
      [{ isFinished: true, finishedOn: 'yesterday' }, 400],
      [{}, 400],
    ] as const) {
      assert.equal((await save(reader, reading)).status, status, JSON.stringify(reading));
    }
    assert.equal((await rate(reader, 4)).status, 422);

    await save(reader, { isFinished: true });
    for (const rating of [0, 6, 3.5]) {
      assert.equal((await rate(reader, rating)).status, 400, String(rating));
    }
  });

  test('is only for owned books, in any edition', async () => {
    assert.equal((await save(reader, { isFinished: true })).status, 409);
    assert.equal((await rate(reader, 4)).status, 409);

    await own(reader, HARDCOVER);
    assert.equal((await save(reader, { isFinished: true })).status, 200);
    await own(reader, PAPERBACK);
    assert.equal((await rate(reader, 4)).status, 200);
    assert.equal((await list(reader)).length, 1);
  });

  test('keeps the readings and the rating of a book that leaves the collection', async () => {
    const entry = await own(reader);
    await save(reader, { isFinished: true });
    await rate(reader, 4);
    await save(reader, { isFinished: false });
    await call('DELETE', `collection/owned-books/${entry}`, reader);

    assert.deepEqual(await list(reader), []);
    assert.equal((await rate(reader, 1)).status, 409);
    assert.deepEqual(await stats(reader), {
      averageRating: 4,
      ratingCount: 1,
      ratings: [0, 0, 0, 1, 0],
      readingCount: 0,
      readCount: 1,
    });

    await own(reader);
    const [{ rating, readings }] = await list(reader);
    assert.equal(rating, 4);
    assert.equal(readings.length, 2);
  });

  test('adds up what all the readers say, without naming them', async () => {
    assert.deepEqual(await stats(reader), {
      ratingCount: 0,
      ratings: [0, 0, 0, 0, 0],
      readingCount: 0,
      readCount: 0,
    });

    for (const [cookie, stars] of [
      [reader, 5],
      [stranger, 2],
    ] as const) {
      await own(cookie);
      await save(cookie, { isFinished: true });
      await save(cookie, { isFinished: true });
      await rate(cookie, 1);
      assert.equal((await rate(cookie, stars)).body.rating, stars);
    }
    await save(stranger, { isFinished: false });

    assert.deepEqual(await stats(reader), {
      averageRating: 3.5,
      ratingCount: 2,
      ratings: [0, 1, 0, 0, 1],
      readingCount: 1,
      readCount: 2,
    });

    await call('DELETE', `reading/books/${bookId}/rating`, stranger);
    assert.equal((await stats(reader)).averageRating, 5);
    assert.equal((await list(reader))[0].rating, 5);
  });

  test('does not touch the readings of anybody else', async () => {
    await own(reader);
    await own(stranger);
    const id = randomUUID();
    await save(reader, { isFinished: true }, id);
    await save(stranger, { isFinished: false }, id);

    await call('DELETE', `reading/books/${bookId}/readings/${id}`, stranger);
    assert.equal((await list(reader))[0].status, 'read');
    assert.deepEqual(await list(stranger), []);
  });

  test('keeps one reading in progress when two arrive at once', async () => {
    await own(reader);
    const answers = await Promise.all([
      save(reader, { isFinished: false }),
      save(reader, { isFinished: false }),
    ]);

    assert.deepEqual(answers.map(({ status }) => status).sort(), [200, 422]);
  });

  test('tells nothing about the private books of others', async () => {
    const { body } = await call('POST', 'catalog/books', stranger, {
      title: 'Cuentos de casa',
      authors: ['Ana Pérez'],
    });
    const id = body.book?.id ?? body.id;
    assert.ok(id, JSON.stringify(body));

    assert.equal((await call('GET', `reading/books/${id}/stats`, stranger)).status, 200);
    assert.equal((await call('GET', `reading/books/${id}/stats`, reader)).status, 404);
  });
});
