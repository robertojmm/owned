import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, test } from 'node:test';
import type { NestApplication } from '@nestjs/core';

import type { UnknownAny } from '@owned/custom-types';
import {
  PublicProfileResponseSchema,
  YearInReviewResponseSchema,
} from '@owned/reading-infrastructure';

import { signUp, startTestApp } from './test-support/test-app.js';

const WORKS = [
  { isbn: '9788497596671', bookId: 'OL893415W', title: 'Dune' },
  { isbn: '9780141439518', bookId: 'OL66554W', title: 'Pride and Prejudice' },
  { isbn: '9780141182803', bookId: 'OL1168007W', title: 'Mrs Dalloway' },
];

describe('Reading goals', () => {
  const year = new Date().getUTCFullYear();
  let app: NestApplication;
  let url: string;
  let ana: string;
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

  const read = (bookId: string, reading: object) =>
    ok('PUT', `reading/books/${bookId}/readings/${randomUUID()}`, ana, reading);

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

    for (const { isbn } of WORKS) {
      const { book } = await ok('GET', `catalog/editions/${isbn}`, ana);
      ids.push(book.id);
      await ok('POST', 'collection/owned-books', ana, { bookId: book.id });
    }
  });

  after(() => app?.close());

  test('counts every reading finished in the year, rereads and undated ones included', async () => {
    const [dune, pride, dalloway] = ids;

    assert.deepEqual(await ok('GET', `reading/goals/${year}`, ana), { year, finishedCount: 0 });
    assert.deepEqual(await ok('PUT', `reading/goals/${year}`, ana, { target: 3 }), {
      year,
      target: 3,
      finishedCount: 0,
    });

    await read(dune, { isFinished: true });
    await read(dune, { isFinished: true, finishedOn: `${year}-02-01` });
    await read(pride, {
      isFinished: true,
      startedOn: `${year - 1}-12-20`,
      finishedOn: `${year}-01-03`,
    });
    await read(dalloway, { isFinished: true, finishedOn: `${year - 1}-06-01` });
    await read(dalloway, { isFinished: false });

    assert.deepEqual(await ok('GET', `reading/goals/${year}`, ana), {
      year,
      target: 3,
      finishedCount: 3,
    });
    assert.equal((await ok('GET', `reading/goals/${year - 1}`, ana)).finishedCount, 1);
  });

  test('takes goals of one to 365 books, for the year before, this one or the next', async () => {
    assert.equal((await call('PUT', `reading/goals/${year}`, ana, { target: 0 })).status, 400);
    assert.equal((await call('PUT', `reading/goals/${year}`, ana, { target: 366 })).status, 400);
    assert.equal((await call('PUT', `reading/goals/${year + 2}`, ana, { target: 5 })).status, 422);
    assert.equal((await call('PUT', `reading/goals/${year + 1}`, ana, { target: 5 })).status, 200);
    assert.equal((await call('GET', `reading/goals/${year}`, '')).status, 401);

    assert.deepEqual(await ok('DELETE', `reading/goals/${year + 1}`, ana), {
      year: year + 1,
      finishedCount: 0,
    });
    assert.equal((await ok('GET', `reading/goals/${year + 1}`, ana)).target, undefined);
  });

  test('shows the goal on the public profile and in the year in review', async () => {
    const { avatar } = await ok('GET', 'reading/profile', ana);
    await ok('PUT', 'reading/profile', ana, { avatar, isPublic: true });

    const profile = PublicProfileResponseSchema.validate(await ok('GET', 'readers/ana', sara));
    const review = YearInReviewResponseSchema.validate(
      await ok('GET', `readers/ana/years/${year}`, sara),
    );
    const before = YearInReviewResponseSchema.validate(
      await ok('GET', `readers/ana/years/${year - 1}`, sara),
    );

    assert.deepEqual(profile.goal, { year, target: 3, finishedCount: 3 });
    assert.deepEqual(review.goal, { target: 3, finishedCount: 3 });
    assert.equal(before.goal, undefined);

    await ok('PUT', 'reading/profile', ana, { avatar, isPublic: false });
    assert.equal((await call('GET', 'readers/ana', sara)).status, 404);
  });
});
