import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import type { Kysely } from 'kysely';

import { type BookMatch, toEditionView } from '@owned/catalog-application';
import { Edition } from '@owned/catalog-domain';
import type { Database } from '@owned/database';
import { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { BookId, Isbn } from '@owned/shared-kernel';

import { createDatabase } from '../test-support/database';
import { KyselyCatalogRepository } from './kysely-catalog.repository';

const PAPERBACK = Isbn.fromString('9788466356961');
const OLD_PAPERBACK = Isbn.fromString('9788497596671');

const duneMessiah: BookMatch = {
  book: {
    source: { provider: 'open-library', bookId: 'OL893461W' },
    title: 'Dune Messiah',
    authors: ['Frank Herbert', 'Uno, "otro" y {más}'],
  },
  edition: {
    title: 'El mesías de Dune',
    subtitle: 'Las crónicas de Dune, 2',
    publisher: 'Debolsillo',
    publishedYear: 2021,
    language: 'es',
    coverUrl: 'https://covers.openlibrary.org/b/id/14060987-M.jpg',
  },
};

describe('KyselyCatalogRepository', () => {
  let db: Kysely<Database>;
  let uow: KyselyUnitOfWork<Database>;
  let catalog: KyselyCatalogRepository;

  const add = (isbn: Isbn, match: BookMatch) => uow.run(() => catalog.findOrAdd(isbn, match));

  before(async () => {
    db = await createDatabase();
    uow = new KyselyUnitOfWork(db);
    catalog = new KyselyCatalogRepository(uow);
  });

  beforeEach(async () => {
    await db.deleteFrom('edition').execute();
    await db.deleteFrom('bookSource').execute();
    await db.deleteFrom('book').execute();
  });

  after(() => db?.destroy());

  async function countRows() {
    const books = await db.selectFrom('book').select('id').execute();
    const editions = await db.selectFrom('edition').select('isbn').execute();

    return { books: books.length, editions: editions.length };
  }

  test('finds nothing when the edition is not known', async () => {
    assert.equal(await catalog.findByIsbn(PAPERBACK), undefined);
  });

  test('gives back what was added', async () => {
    const added = await add(PAPERBACK, duneMessiah);
    const found = await catalog.findByIsbn(PAPERBACK);

    assert.ok(found);
    assert.deepEqual(toEditionView(found), {
      isbn: '9788466356961',
      ...duneMessiah.edition,
      book: {
        id: added.book.id.toPrimitives(),
        title: 'Dune Messiah',
        authors: ['Frank Herbert', 'Uno, "otro" y {más}'],
      },
    });
  });

  test('keeps unknown details as unknown', async () => {
    const entry = await add(PAPERBACK, {
      book: { ...duneMessiah.book, authors: [] },
      edition: { title: 'El mesías de Dune' },
    });

    assert.deepEqual(entry.book.authors, []);
    assert.equal(entry.edition.publisher, undefined);
    assert.equal(entry.edition.publishedYear, undefined);
  });

  test('shares the book among its editions', async () => {
    const first = await add(PAPERBACK, duneMessiah);
    const second = await add(OLD_PAPERBACK, {
      ...duneMessiah,
      edition: { title: 'El Mesias De Dune', publishedYear: 2003 },
    });

    assert.ok(first.book.isEqualTo(second.book));
    assert.ok(!first.edition.isEqualTo(second.edition));
    assert.deepEqual(await countRows(), { books: 1, editions: 2 });
  });

  test('keeps the first one when the same edition is added again', async () => {
    const first = await add(PAPERBACK, duneMessiah);
    const second = await add(PAPERBACK, {
      ...duneMessiah,
      edition: { title: 'Otro título' },
    });

    assert.deepEqual(toEditionView(second), toEditionView(first));
    assert.deepEqual(await countRows(), { books: 1, editions: 1 });
  });

  test('gives the same book to each of its sources', async () => {
    const messiah = await add(PAPERBACK, duneMessiah);
    const source = { provider: 'google-books', bookId: 'another-id' };
    await db
      .insertInto('bookSource')
      .values({
        provider: source.provider,
        providerBookId: source.bookId,
        bookId: messiah.book.id.toPrimitives(),
      })
      .execute();

    const found = await add(OLD_PAPERBACK, {
      ...duneMessiah,
      book: { ...duneMessiah.book, source },
    });

    assert.ok(found.book.isEqualTo(messiah.book));
    assert.deepEqual(await countRows(), { books: 1, editions: 2 });
  });

  test('gives a book by its id and by its source', async () => {
    const added = await uow.run(() => catalog.findOrAddBook(duneMessiah.book));

    assert.deepEqual(await catalog.findBook(added.id), added);
    assert.deepEqual(await catalog.findBookBySource(duneMessiah.book.source), added);
    assert.ok((await add(PAPERBACK, duneMessiah)).book.isEqualTo(added));
    assert.equal(await catalog.findBook(BookId.generate()), undefined);
    assert.equal(
      await catalog.findBookBySource({ provider: 'google-books', bookId: 'OL893461W' }),
      undefined,
    );
  });

  test('adds many editions at once, keeping those already known', async () => {
    const { book } = await add(PAPERBACK, duneMessiah);
    const { source } = duneMessiah.book;
    const fetchedAt = new Date('2026-12-17T10:00:00Z');
    assert.deepEqual(await catalog.findSources(book.id), [
      { source, editionsFetchedAt: undefined },
    ]);

    await uow.run(() =>
      catalog.addEditions(
        source,
        [PAPERBACK, OLD_PAPERBACK].map(isbn => new Edition(isbn, book.id, { title: 'Otro' })),
        fetchedAt,
      ),
    );

    const titles = (await catalog.findEditions(book.id)).map(edition => edition.title).sort();
    assert.deepEqual(titles, ['El mesías de Dune', 'Otro']);
    assert.deepEqual(await catalog.findSources(book.id), [
      { source, editionsFetchedAt: fetchedAt },
    ]);
  });

  test('keeps nothing when the transaction fails', async () => {
    await assert.rejects(
      uow.run(async () => {
        await catalog.findOrAdd(PAPERBACK, duneMessiah);
        throw new Error('something else failed');
      }),
      { message: 'something else failed' },
    );

    assert.deepEqual(await countRows(), { books: 0, editions: 0 });
    assert.deepEqual(await db.selectFrom('bookSource').selectAll().execute(), []);
  });

  test('cannot be left halfway by forgetting the transaction', async () => {
    await assert.rejects(catalog.findOrAdd(PAPERBACK, duneMessiah), /book_source_book_id_fkey/);

    assert.deepEqual(await countRows(), { books: 0, editions: 0 });
  });

  test('tells apart books with the same title', async () => {
    const messiah = await add(PAPERBACK, duneMessiah);
    const namesake = await add(OLD_PAPERBACK, {
      ...duneMessiah,
      book: { ...duneMessiah.book, source: { provider: 'open-library', bookId: 'OL1W' } },
    });

    assert.ok(!messiah.book.isEqualTo(namesake.book));
  });
});
