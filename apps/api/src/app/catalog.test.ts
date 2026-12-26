import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import type { NestApplication } from '@nestjs/core';

import {
  BookMatchesResponseSchema,
  BookResponseSchema,
  EditionOptionsResponseSchema,
  EditionResponseSchema,
} from '@owned/catalog-infrastructure';
import type { UnknownAny } from '@owned/custom-types';

import { FakeJobQueue } from './test-support/fake-job-queue.js';
import type { FakeMetadataProvider } from './test-support/fake-metadata-provider.js';
import { signUp, startTestApp } from './test-support/test-app.js';

const ISBN = '9788466356961';

const duneMessiah = {
  book: {
    source: { provider: 'open-library', bookId: 'OL893461W' },
    title: 'Dune Messiah',
    authors: ['Frank Herbert'],
  },
  edition: { title: 'El mesías de Dune', publisher: 'Debolsillo', publishedYear: 2021 },
};

describe('Catalog API', () => {
  let app: NestApplication;
  let url: string;
  let provider: FakeMetadataProvider;
  const jobs = new FakeJobQueue();
  let cookie: string;

  async function get(path: string, headers: Record<string, string> = { cookie }) {
    const response = await fetch(`${url}/api/v1/catalog/${path}`, { headers });

    return { status: response.status, body: (await response.json()) as UnknownAny };
  }

  before(async () => {
    ({ app, url, metadataProvider: provider } = await startTestApp({ jobs }));

    cookie = await signUp(url, 'reader');
  });

  beforeEach(() => {
    provider.requests.length = 0;
    provider.isDown = false;
    provider.editions.clear();
    jobs.jobs.length = 0;
  });

  after(() => app?.close());

  test('is only for signed-in users', async () => {
    assert.equal((await get(`editions/${ISBN}`, {})).status, 401);
    assert.equal((await get('books?text=dune&language=es', {})).status, 401);
    assert.deepEqual(provider.requests, []);
  });

  test('finds an edition, asking the provider only the first time', async () => {
    provider.editions.set(ISBN, duneMessiah);

    const first = await get(`editions/${ISBN}`);
    const second = await get('editions/978-84-663-5696-1');

    assert.equal(first.status, 200, JSON.stringify(first.body));
    EditionResponseSchema.validate(first.body);
    assert.equal(first.body.title, 'El mesías de Dune');
    assert.equal(first.body.book.title, 'Dune Messiah');
    assert.deepEqual(second.body, first.body);
    assert.deepEqual(provider.requests, [ISBN]);
  });

  test('borrows a cover later on for an edition that comes without one', async () => {
    const isbn = '9788466357005';
    const cover = 'https://covers.openlibrary.org/b/id/7-M.jpg';
    const childrenOfDune = {
      book: { ...duneMessiah.book, source: { provider: 'open-library', bookId: 'OL893516W' } },
      edition: { title: 'Hijos de Dune' },
    };
    provider.editions.set(isbn, childrenOfDune);

    const scanned = await get(`editions/${isbn}`);
    assert.equal(scanned.body.coverUrl, undefined);
    assert.deepEqual(
      jobs.jobs.map(({ name }) => name),
      ['borrow-cover'],
    );

    provider.editions.set(isbn, {
      ...childrenOfDune,
      edition: { title: 'Hijos de Dune', coverUrl: cover, isCoverBorrowed: true },
    });
    await jobs.runAll();

    assert.equal((await get(`editions/${isbn}`)).body.coverUrl, cover);
    assert.deepEqual(provider.requests, [isbn, 'editions of OL893516W']);
  });

  test('asks for no cover when the edition comes with its own', async () => {
    provider.editions.set('9788466394680', {
      book: { ...duneMessiah.book, source: { provider: 'open-library', bookId: 'OL893517W' } },
      edition: { ...duneMessiah.edition, coverUrl: 'https://covers.openlibrary.org/b/id/8-M.jpg' },
    });

    assert.equal((await get('editions/9788466394680')).status, 200);
    assert.deepEqual(jobs.jobs, []);
  });

  test('tells apart not found, not an ISBN and not available', async () => {
    assert.equal((await get('editions/9788466394697')).status, 404);
    assert.equal((await get('editions/9788466394698')).status, 422);

    provider.isDown = true;
    assert.equal((await get('editions/9788466394697')).status, 503);
    assert.equal((await get('books?text=dune&language=es')).status, 503);
  });

  test('opens a book and lists its editions', async () => {
    provider.editions.set(ISBN, duneMessiah);
    provider.editions.set('9780441015610', { ...duneMessiah, edition: { title: 'Dune Messiah' } });

    const book = await get('books/by-source/open-library/OL893461W');
    assert.equal(book.status, 200, JSON.stringify(book.body));
    BookResponseSchema.validate(book.body);

    const editions = await get(`books/${book.body.id}/editions?language=es`);
    assert.equal(editions.status, 200, JSON.stringify(editions.body));
    EditionOptionsResponseSchema.validate(editions.body);
    assert.deepEqual(
      editions.body.map((edition: UnknownAny) => [edition.isbn, edition.isInLanguage]),
      [
        [ISBN, true],
        ['9780441015610', false],
      ],
    );
  });

  test('tells apart the books that do not exist', async () => {
    const unknown = '3f2a8f3e-94a5-4d0e-9d0a-0f6a1f6f2b11';

    assert.equal((await get('books/by-source/open-library/OL1W')).status, 404);
    assert.equal((await get(`books/${unknown}/editions?language=es`)).status, 404);
    assert.equal((await get('books/dune/editions?language=es')).status, 400);
    assert.equal((await get(`books/${unknown}/editions`)).status, 400);
    assert.equal((await get(`books/${unknown}/editions?language=es`, {})).status, 401);
  });

  test('searches books', async () => {
    const unknown = {
      ...duneMessiah,
      book: { ...duneMessiah.book, source: { provider: 'open-library', bookId: 'OL2W' } },
    };
    provider.editions.set(ISBN, duneMessiah);
    provider.editions.set('9780441015610', unknown);
    const { body: known } = await get('books/by-source/open-library/OL893461W');
    provider.requests.length = 0;

    const { status, body } = await get('books?text=mes%C3%ADas&language=es');

    assert.equal(status, 200, JSON.stringify(body));
    BookMatchesResponseSchema.validate(body);
    assert.deepEqual(body, [
      { ...duneMessiah, book: { ...duneMessiah.book, id: known.id } },
      unknown,
    ]);
    assert.deepEqual(provider.requests, [{ text: 'mesías', language: 'es' }]);
  });

  test('rejects searches that make no sense without asking the provider', async () => {
    for (const query of [
      '',
      'text=dune',
      'language=es',
      'text=d&language=es',
      'text=%20%20%20&language=es',
      'text=dune&language=spanish',
      'text=dune&language=es&more=1',
    ]) {
      assert.equal((await get(`books?${query}`)).status, 400, query);
    }
    assert.deepEqual(provider.requests, []);
  });
});
