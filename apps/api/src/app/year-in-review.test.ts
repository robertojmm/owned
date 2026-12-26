import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, test } from 'node:test';

import type { UnknownAny } from '@owned/custom-types';
import { YearInReviewResponseSchema } from '@owned/reading-infrastructure';

import { FakeJobQueue } from './test-support/fake-job-queue.js';
import { signUp, startTestApp } from './test-support/test-app.js';

const WORKS = [
  { isbn: '9788466356961', bookId: 'OL893461W', title: 'Dune Messiah', author: 'Frank Herbert' },
  { isbn: '9788497596671', bookId: 'OL893415W', title: 'Dune', author: 'Frank Herbert' },
  {
    isbn: '9780141439518',
    bookId: 'OL66554W',
    title: 'Pride and Prejudice',
    author: 'Jane Austen',
  },
];

describe('Year in review API', () => {
  const jobs = new FakeJobQueue();
  let started: Awaited<ReturnType<typeof startTestApp>>;
  let ana: string;
  let bea: string;
  const ids: string[] = [];

  async function call(method: string, path: string, cookie: string, body?: object) {
    const response = await fetch(`${started.url}/api/v1/${path}`, {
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

  const finish = (bookId: string, startedOn: string | undefined, finishedOn: string) =>
    ok('PUT', `reading/books/${bookId}/readings/${randomUUID()}`, ana, {
      isFinished: true,
      ...(startedOn && { startedOn }),
      finishedOn,
    });

  const yearOf = async (cookie: string, username: string, year: number) =>
    YearInReviewResponseSchema.validate(
      await ok('GET', `readers/${username}/years/${year}`, cookie),
    );

  before(async () => {
    started = await startTestApp({ jobs });

    for (const { isbn, bookId, title, author } of WORKS) {
      started.metadataProvider.editions.set(isbn, {
        book: { source: { provider: 'open-library', bookId }, title, authors: [author] },
        edition: { title },
      });
    }
    started.metadataProvider.editionInformation.set(WORKS[0]?.isbn ?? '', { pageCount: 304 });
    started.metadataProvider.editionInformation.set(WORKS[1]?.isbn ?? '', { pageCount: 600 });
    ana = await signUp(started.url, 'AnaReads');
    bea = await signUp(started.url, 'bea');

    for (const { isbn } of WORKS) {
      const { book } = await ok('GET', `catalog/editions/${isbn}`, ana);
      ids.push(book.id);
      await ok('POST', 'collection/owned-books', ana, { bookId: book.id, isbn });
    }

    const [messiah = '', dune = '', pride = ''] = ids;
    const secret = await ok('POST', 'catalog/books', ana, {
      title: 'Diario secreto',
      authors: ['Frank Herbert'],
    });
    await ok('POST', 'collection/owned-books', ana, { bookId: secret.id });

    await finish(dune, '2025-11-20', '2025-12-30');
    await finish(dune, '2026-01-01', '2026-01-10');
    await finish(messiah, '2026-01-12', '2026-01-14');
    await finish(pride, undefined, '2026-07-01');
    await finish(secret.id, undefined, '2026-08-01');
    await ok('PUT', `reading/books/${dune}/rating`, ana, { rating: 5 });
    await ok('PUT', `reading/books/${pride}/rating`, ana, { rating: 3 });
    await ok('PUT', `reading/books/${ids[2]}/readings/${randomUUID()}`, ana, { isFinished: true });
  });

  after(() => started?.app.close());

  test('is only for signed-in users', async () => {
    assert.equal((await call('GET', 'readers/anareads/years/2026', '')).status, 401);
  });

  test('sums up the own year, and looks up the pages it does not know yet', async () => {
    const first = await yearOf(ana, 'AnaReads', 2026);

    assert.equal(first.isOwn, true);
    assert.equal(first.readCount, 4);
    assert.deepEqual(first.years, [2026, 2025]);
    assert.equal(first.previousYearCount, 1);
    assert.equal(first.addedCount, 4);
    assert.equal(first.rereadCount, 1);
    assert.equal(first.undatedCount, 1);
    assert.deepEqual(first.months, [2, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0]);
    assert.equal(first.pages, undefined);
    assert.equal(first.pendingPageCount, 3);
    assert.deepEqual(
      first.books.map(({ title }) => title),
      ['Dune', 'Dune Messiah', 'Pride and Prejudice', 'Diario secreto'],
    );
    assert.deepEqual(
      first.favorites.map(({ title }) => title),
      ['Dune'],
    );
    assert.deepEqual(first.topAuthor, { name: 'Frank Herbert', count: 3 });
    assert.deepEqual(
      { title: first.fastest?.title, days: first.fastest?.days },
      { title: 'Dune Messiah', days: 3 },
    );
    assert.equal(first.averageRating, 4);
    assert.deepEqual(
      jobs.jobs
        .filter(({ name }) => name === 'look-up-edition-details')
        .map(({ name, data }) => ({
          name,
          isbns: [...(data as { isbns: string[] }).isbns].sort(),
        })),
      [{ name: 'look-up-edition-details', isbns: WORKS.map(({ isbn }) => isbn).sort() }],
    );

    await jobs.runAll();
    const second = await yearOf(ana, 'anareads', 2026);

    assert.deepEqual(second.pages, { total: 904, bookCount: 2 });
    assert.equal(second.pendingPageCount, 0);
  });

  test('shows a public year to others, never naming the books added by hand', async () => {
    assert.equal((await call('GET', 'readers/anareads/years/2026', bea)).status, 404);

    const { avatar } = await ok('GET', 'reading/profile', ana);
    await ok('PUT', 'reading/profile', ana, { avatar, isPublic: true });
    const seen = await yearOf(bea, 'anareads', 2026);

    assert.equal(seen.isOwn, false);
    assert.equal(seen.readCount, 4);
    assert.equal(seen.undatedCount, undefined);
    assert.deepEqual(
      seen.books.map(({ title }) => title),
      ['Dune', 'Dune Messiah', 'Pride and Prejudice'],
    );
    assert.deepEqual(seen.topAuthor, { name: 'Frank Herbert', count: 2 });
    assert.equal(seen.fastest, undefined);
    assert.equal(seen.longest, undefined);
    assert.ok(seen.books.every(({ finishedOn }) => finishedOn === undefined));
    assert.deepEqual(seen.months, [2, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0]);
  });

  test('turns away years that make no sense', async () => {
    for (const year of ['26', '1800', 'next']) {
      assert.equal((await call('GET', `readers/anareads/years/${year}`, ana)).status, 400, year);
    }
  });
});
