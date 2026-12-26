import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, test } from 'node:test';
import type { NestApplication } from '@nestjs/core';
import type { Kysely } from 'kysely';

import type { UnknownAny } from '@owned/custom-types';
import type { Database } from '@owned/database';

import type { FakeMetadataProvider } from './test-support/fake-metadata-provider.js';
import { callAuth, readCookie, signUp, startTestApp } from './test-support/test-app.js';

const KEPT_ISBN = '9788466356961';
const GONE_ISBN = '9788497596671';

describe('Admin catalog tools API', () => {
  let app: NestApplication;
  let url: string;
  let db: Kysely<Database>;
  let provider: FakeMetadataProvider;
  let admin: string;
  let marta: string;
  let lucas: string;
  let ines: string;
  let kept: string;
  let gone: string;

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

  const read = (cookie: string, bookId: string) =>
    ok('PUT', `reading/books/${bookId}/readings/${randomUUID()}`, cookie, { isFinished: true });

  before(async () => {
    ({ app, url, db, metadataProvider: provider } = await startTestApp());

    await signUp(url, 'keeper');
    await db.updateTable('user').set({ role: 'admin' }).where('username', '=', 'keeper').execute();
    admin = await readCookie(
      await callAuth(url, 'sign-in/username', { username: 'keeper', password: 'Password1234!' }),
    );
    marta = await signUp(url, 'marta');
    lucas = await signUp(url, 'lucas');
    ines = await signUp(url, 'ines');

    kept = (
      await ok('POST', 'catalog/books', admin, {
        title: 'Dune',
        authors: ['Frank Herbert'],
        edition: { isbn: KEPT_ISBN },
      })
    ).id;
    gone = (
      await ok('POST', 'catalog/books', admin, {
        title: 'Dune.',
        authors: ['F. Herbert'],
        edition: { isbn: GONE_ISBN },
      })
    ).id;
  });

  after(() => app?.close());

  test('is only for administrators', async () => {
    assert.equal((await call('GET', 'admin/catalog', marta)).status, 403);
    assert.equal((await call('PUT', `admin/catalog/${kept}`, marta, {})).status, 403);
    assert.equal(
      (await call('POST', `admin/catalog/${kept}/merge`, marta, { goneBookId: gone })).status,
      403,
    );
  });

  test('searches common books by title or author, never the books of a reader', async () => {
    await ok('POST', 'catalog/books', marta, { title: 'Mi Dune secreto', authors: ['Marta'] });

    const byTitle = await ok('GET', 'admin/catalog?q=DUNE', admin);
    assert.deepEqual(
      byTitle.items.map(({ title }: UnknownAny) => title),
      ['Dune', 'Dune.'],
    );
    assert.equal((await ok('GET', 'admin/catalog?q=f.%20herb', admin)).items[0].title, 'Dune.');
    assert.equal((await ok('GET', 'admin/catalog?q=marta', admin)).total, 0);
  });

  test('merges a duplicate, moving its readers and telling their devices', async () => {
    await ok('POST', 'collection/owned-books', lucas, { bookId: gone });
    await read(lucas, gone);
    await ok('PUT', `reading/books/${gone}/rating`, lucas, { rating: 4 });
    await ok('PUT', `reading/books/${gone}/review`, lucas, { text: 'Arena', hasSpoilers: false });

    await ok('POST', 'collection/owned-books', marta, { bookId: kept, isbn: KEPT_ISBN });
    await ok('POST', 'collection/wanted-books', marta, { bookId: gone });
    await read(marta, kept);
    await ok('PUT', `reading/books/${kept}/rating`, marta, { rating: 2 });
    await ok('PUT', `reading/books/${kept}/review`, marta, { text: 'Gusanos', hasSpoilers: false });
    await db
      .updateTable('rating')
      .set({ createdAt: new Date('2026-01-01T00:00:00Z') })
      .where('bookId', '=', kept)
      .execute();
    await db
      .insertInto('rating')
      .values({ userId: (await idOf('marta')) ?? '', bookId: gone, stars: 5 })
      .execute();

    await ok('POST', 'collection/owned-books', ines, { bookId: gone, isbn: GONE_ISBN });
    const { cursor: inesCursor } = await ok('GET', 'sync/pull?since=0', ines);
    const { cursor } = await ok('GET', 'sync/pull?since=0', lucas);
    const merged = await ok('POST', `admin/catalog/${kept}/merge`, admin, { goneBookId: gone });
    assert.deepEqual(merged, { editionCount: 1, readerCount: 3 });

    assert.equal((await call('GET', `admin/catalog/${gone}`, admin)).status, 404);
    const book = await ok('GET', `admin/catalog/${kept}`, admin);
    assert.deepEqual(
      book.editions.map(({ isbn }: UnknownAny) => isbn).sort(),
      [GONE_ISBN, KEPT_ISBN].sort(),
    );
    assert.deepEqual([book.ownerCount, book.wisherCount, book.readerCount], [3, 0, 2]);

    assert.deepEqual(await ok('GET', 'collection/wanted-books', marta), []);
    const lucasBooks = await ok('GET', 'collection/owned-books', lucas);
    assert.deepEqual(
      lucasBooks.map(({ bookId }: UnknownAny) => bookId),
      [kept],
    );

    const ratings = await db
      .selectFrom('rating')
      .innerJoin('user', 'user.id', 'rating.userId')
      .select(['user.username', 'rating.bookId', 'rating.stars'])
      .orderBy('user.username')
      .execute();
    assert.deepEqual(ratings, [
      { username: 'lucas', bookId: kept, stars: 4 },
      { username: 'marta', bookId: kept, stars: 5 },
    ]);

    const reviews = await ok('GET', `reading/books/${kept}/reviews`, marta);
    assert.equal(reviews.own.text, 'Gusanos');
    assert.deepEqual(
      reviews.reviews.map(({ text }: UnknownAny) => text),
      ['Arena'],
    );

    const pulled = await ok('GET', `sync/pull?since=${cursor}`, lucas);
    assert.deepEqual(
      pulled.entries.map(({ key, isKept }: UnknownAny) => [key, isKept.value]).sort(),
      [
        [`owned:book:${gone}`, false],
        [`owned:book:${kept}`, true],
      ].sort(),
    );
    assert.deepEqual(
      pulled.readings.map(({ bookId, value }: UnknownAny) => [bookId, value === null]).sort(),
      [
        [gone, true],
        [gone, true],
        [kept, false],
        [kept, false],
      ].sort(),
    );

    const inesPulled = await ok('GET', `sync/pull?since=${inesCursor}`, ines);
    assert.deepEqual(
      inesPulled.entries.map(({ key, isKept, bookId }: UnknownAny) => [
        key,
        isKept.value,
        bookId.value,
      ]),
      [[`owned:isbn:${GONE_ISBN}`, true, kept]],
    );
    assert.deepEqual(
      (await ok('GET', 'collection/owned-books', ines)).map(({ bookId }: UnknownAny) => bookId),
      [kept],
    );

    assert.equal(
      (await call('POST', `admin/catalog/${kept}/merge`, admin, { goneBookId: kept })).status,
      422,
    );
    assert.equal(
      (await call('POST', `admin/catalog/${kept}/merge`, admin, { goneBookId: gone })).status,
      404,
    );
  });

  test('corrects a book and its editions, and logs every change', async () => {
    assert.equal(
      (
        await call('PUT', `admin/catalog/${kept}`, admin, {
          title: '  Dune  ',
          authors: ['Frank Herbert', 'Frank  Herbert'],
        })
      ).status,
      204,
    );
    assert.equal(
      (
        await call('PUT', `admin/editions/${GONE_ISBN}`, admin, {
          title: 'Dune',
          publisher: 'Debolsillo',
          publishedYear: 2019,
          language: 'ES',
        })
      ).status,
      204,
    );
    assert.equal(
      (
        await call('PUT', `admin/editions/${GONE_ISBN}`, admin, {
          title: 'Dune',
          language: 'spanish',
        })
      ).status,
      400,
    );
    assert.equal(
      (await call('PUT', `admin/editions/0000000000`, admin, { title: 'Dune' })).status,
      404,
    );

    const book = await ok('GET', `admin/catalog/${kept}`, admin);
    assert.deepEqual(book.authors, ['Frank Herbert']);
    assert.deepEqual(
      book.editions.find(({ isbn }: UnknownAny) => isbn === GONE_ISBN),
      {
        isbn: GONE_ISBN,
        title: 'Dune',
        publisher: 'Debolsillo',
        publishedYear: 2019,
        language: 'es',
        isCoverBorrowed: false,
        isCoverChosen: false,
        ownerCount: 1,
      },
    );

    const { latestActions } = await ok('GET', 'admin/overview', admin);
    assert.deepEqual(
      latestActions.map(({ action, targetName, detail }: UnknownAny) => [
        action,
        targetName,
        detail,
      ]),
      [
        ['correct-edition', 'Dune', `ISBN ${GONE_ISBN}`],
        ['correct-book', 'Dune', undefined],
        ['merge-books', 'Dune', 'Dune. (F. Herbert)'],
      ],
    );
  });

  test('lets a curator choose the cover of an edition among those of the others', async () => {
    const cover = (id: number) => `https://covers.openlibrary.org/b/id/${id}-M.jpg`;
    const book = {
      source: { provider: 'open-library', bookId: 'OL893516W' },
      title: 'Children of Dune',
      authors: ['Frank Herbert'],
    };
    const wrong = '9788466357005';
    const spanish = '9788497596770';
    const english = '9780441104024';
    provider.editions.set(wrong, {
      book,
      edition: { title: 'Hijos de Dune', language: 'es', publishedYear: 2021, coverUrl: cover(1) },
    });
    provider.editions.set(spanish, {
      book,
      edition: { title: 'Hijos de Dune', language: 'es', publishedYear: 2003, coverUrl: cover(2) },
    });
    provider.editions.set(english, {
      book,
      edition: {
        title: 'Children of Dune',
        language: 'en',
        publishedYear: 2008,
        coverUrl: cover(3),
      },
    });
    const coverOf = async (isbn: string) =>
      (await ok('GET', `catalog/editions/${isbn}`, marta)).coverUrl;
    await signUp(url, 'paula');
    await db
      .updateTable('user')
      .set({ role: 'reviewer' })
      .where('username', '=', 'paula')
      .execute();
    const reviewer = await readCookie(
      await callAuth(url, 'sign-in/username', { username: 'paula', password: 'Password1234!' }),
    );

    assert.equal(await coverOf(wrong), cover(1));
    assert.equal((await call('GET', `admin/editions/${wrong}/covers`, marta)).status, 403);

    const choices = await ok('GET', `admin/editions/${wrong}/covers`, reviewer);
    assert.deepEqual(
      choices.lenders.map(({ isbn, coverUrl }: UnknownAny) => [isbn, coverUrl]),
      [
        [spanish, cover(2)],
        [english, cover(3)],
      ],
    );
    assert.equal(choices.coverUrl, cover(1));

    assert.equal(
      (await call('PUT', `admin/editions/${wrong}/cover`, reviewer, { lenderIsbn: spanish }))
        .status,
      204,
    );
    assert.equal(await coverOf(wrong), cover(2));
    assert.equal(
      (await call('PUT', `admin/editions/${wrong}/cover`, reviewer, { lenderIsbn: wrong })).status,
      422,
    );

    const bookId = (await ok('GET', `catalog/editions/${wrong}`, marta)).book.id;
    await ok('POST', `admin/catalog/${bookId}/refresh`, admin);
    await ok('GET', `catalog/books/${bookId}/editions?language=es`, marta);
    assert.equal(await coverOf(wrong), cover(2));

    const chosen = await ok('GET', 'admin/catalog?cover=chosen', reviewer);
    assert.deepEqual(
      chosen.items.map(({ title }: UnknownAny) => title),
      ['Children of Dune'],
    );
    assert.equal((await call('GET', 'admin/catalog?cover=anything', reviewer)).status, 400);
    const detail = await ok('GET', `admin/catalog/${bookId}`, reviewer);
    assert.deepEqual(
      detail.editions
        .filter(({ isbn }: UnknownAny) => isbn === wrong)
        .map(({ isCoverBorrowed, isCoverChosen }: UnknownAny) => [isCoverBorrowed, isCoverChosen]),
      [[true, true]],
    );

    assert.equal((await call('DELETE', `admin/editions/${wrong}/cover`, reviewer)).status, 204);
    assert.equal(await coverOf(wrong), cover(1));

    const { latestActions } = await ok('GET', 'admin/overview', admin);
    assert.deepEqual(
      latestActions.slice(0, 3).map(({ action, detail }: UnknownAny) => [action, detail]),
      [
        ['restore-cover', `ISBN ${wrong}`],
        ['refresh-book', undefined],
        ['choose-cover', `ISBN ${wrong} ← ${spanish}`],
      ],
    );
  });

  async function idOf(username: string) {
    return (
      await db.selectFrom('user').select('id').where('username', '=', username).executeTakeFirst()
    )?.id;
  }
});
