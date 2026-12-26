import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import type { Kysely } from 'kysely';

import {
  type BookMatch,
  EditionAlreadyKnownException,
  toEditionView,
} from '@owned/catalog-application';
import { Book, Edition } from '@owned/catalog-domain';
import type { Database } from '@owned/database';
import { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { BookId, Isbn, UserId } from '@owned/shared-kernel';
import { EntryJournal } from '@owned/sync-journal';
import { SystemClock } from '@owned/system-clock';

import { createDatabase } from '../test-support/database';
import { KyselyBookUsage } from './kysely-book-usage';
import { KyselyCatalogRepository } from './kysely-catalog.repository';

const PAPERBACK = Isbn.fromString('9788466356961');
const OLD_PAPERBACK = Isbn.fromString('9788497596671');

const reader = UserId.generate();
const stranger = UserId.generate();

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

    for (const user of [reader, stranger]) {
      await addUser(db, user);
    }
  });

  beforeEach(async () => {
    await db.deleteFrom('ownedBook').execute();
    await db.deleteFrom('syncEntry').execute();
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
    assert.equal(await catalog.findByIsbn(PAPERBACK, reader), undefined);
  });

  test('gives back what was added', async () => {
    const added = await add(PAPERBACK, duneMessiah);
    const found = await catalog.findByIsbn(PAPERBACK, reader);

    assert.ok(found);
    assert.deepEqual(toEditionView(found), {
      isbn: '9788466356961',
      ...duneMessiah.edition,
      isCoverBorrowed: false,
      book: {
        id: added.book.id.toPrimitives(),
        title: 'Dune Messiah',
        authors: ['Frank Herbert', 'Uno, "otro" y {más}'],
        isManual: false,
        isEditable: false,
        isCommon: true,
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

  test('takes back a borrowed cover when no edition lends one any more', async () => {
    const entry = await add(PAPERBACK, duneMessiah);
    const source = duneMessiah.book.source;
    const borrowed = 'https://covers.openlibrary.org/b/id/2-M.jpg';
    const edition = (isbn: Isbn, coverUrl?: string, isCoverBorrowed?: boolean) =>
      new Edition(isbn, entry.book.id, { title: 'El mesías', coverUrl, isCoverBorrowed });
    const coverOf = async (isbn: Isbn) => {
      const found = await catalog.findByIsbn(isbn, reader);
      return [found?.edition.coverUrl, found?.edition.isCoverBorrowed];
    };

    await uow.run(() =>
      catalog.addEditions(source, [edition(OLD_PAPERBACK, borrowed, true)], new Date()),
    );
    await uow.run(() =>
      catalog.addEditions(source, [edition(OLD_PAPERBACK), edition(PAPERBACK)], new Date()),
    );

    assert.deepEqual(await coverOf(OLD_PAPERBACK), [undefined, false]);
    assert.deepEqual(await coverOf(PAPERBACK), [duneMessiah.edition.coverUrl, false]);
  });

  test('leaves alone a cover chosen by a curator', async () => {
    const entry = await add(OLD_PAPERBACK, duneMessiah);
    const chosen = 'https://covers.openlibrary.org/b/id/4-M.jpg';
    await uow.db
      .updateTable('edition')
      .set({ coverUrl: chosen, isCoverBorrowed: true, coverChosenAt: new Date() })
      .where('isbn', '=', OLD_PAPERBACK.toPrimitives())
      .execute();

    await uow.run(() =>
      catalog.addEditions(
        duneMessiah.book.source,
        [
          new Edition(OLD_PAPERBACK, entry.book.id, {
            title: 'El mesías',
            coverUrl: 'https://covers.openlibrary.org/b/id/2-M.jpg',
            isCoverBorrowed: true,
          }),
        ],
        new Date(),
      ),
    );

    const found = await catalog.findByIsbn(OLD_PAPERBACK, reader);
    assert.deepEqual([found?.edition.coverUrl, found?.edition.isCoverBorrowed], [chosen, true]);
  });

  test('fills in the covers editions lack, but never replaces one of their own', async () => {
    const entry = await add(PAPERBACK, duneMessiah);
    const source = duneMessiah.book.source;
    const own = 'https://covers.openlibrary.org/b/id/1-M.jpg';
    const borrowed = 'https://covers.openlibrary.org/b/id/2-M.jpg';
    const better = 'https://covers.openlibrary.org/b/id/3-M.jpg';
    const edition = (isbn: Isbn, coverUrl?: string, isCoverBorrowed?: boolean) =>
      new Edition(isbn, entry.book.id, { title: 'El mesías', coverUrl, isCoverBorrowed });
    const coverOf = async (isbn: Isbn) => {
      const found = await catalog.findByIsbn(isbn, reader);
      return [found?.edition.coverUrl, found?.edition.isCoverBorrowed];
    };

    await uow.run(() =>
      catalog.addEditions(source, [edition(OLD_PAPERBACK, borrowed, true)], new Date()),
    );
    assert.deepEqual(await coverOf(OLD_PAPERBACK), [borrowed, true]);

    await uow.run(() =>
      catalog.addEditions(
        source,
        [edition(OLD_PAPERBACK, better, true), edition(PAPERBACK, own, true)],
        new Date(),
      ),
    );
    assert.deepEqual(await coverOf(OLD_PAPERBACK), [better, true]);
    assert.deepEqual(await coverOf(PAPERBACK), [duneMessiah.edition.coverUrl, false]);

    await uow.run(() => catalog.addEditions(source, [edition(OLD_PAPERBACK, own)], new Date()));
    assert.deepEqual(await coverOf(OLD_PAPERBACK), [own, false]);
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

    assert.deepEqual(await catalog.findBook(added.id, reader), added);
    assert.deepEqual(await catalog.findBookBySource(duneMessiah.book.source), added);
    assert.ok((await add(PAPERBACK, duneMessiah)).book.isEqualTo(added));
    assert.equal(await catalog.findBook(BookId.generate(), reader), undefined);
    assert.equal(
      await catalog.findBookBySource({ provider: 'google-books', bookId: 'OL893461W' }),
      undefined,
    );
  });

  test('tells which books of a provider it already has', async () => {
    const { book } = await add(PAPERBACK, duneMessiah);
    const { source } = duneMessiah.book;

    assert.deepEqual(
      await catalog.findKnownBooks([
        { provider: 'google-books', bookId: source.bookId },
        { provider: source.provider, bookId: 'OL1W' },
        source,
      ]),
      [{ id: book.id, source }],
    );
    assert.deepEqual(await catalog.findKnownBooks([]), []);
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

    const titles = (await catalog.findEditions(book.id, reader))
      .map(edition => edition.title)
      .sort();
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

  describe('with books added by hand', () => {
    const write = (title: string, isbn?: Isbn, authors = ['Ana Pérez']) => {
      const book = new Book(BookId.generate(), { title, authors });

      return { book, edition: isbn && new Edition(isbn, book.id, { title, publisher: 'Nova' }) };
    };
    const addManual = (book: ReturnType<typeof write>, ownerId?: UserId) =>
      uow.run(() => catalog.addManualBook(book, ownerId));
    const search = async (text: string, userId = reader) =>
      (await catalog.searchManualBooks(text, userId)).map(({ book }) => book.title);

    test('keeps the private ones for their reader', async () => {
      const own = write('Cuentos', PAPERBACK);
      await addManual(own, reader);

      assert.ok((await catalog.findByIsbn(PAPERBACK, reader))?.book.isEqualTo(own.book));
      assert.ok(await catalog.findBook(own.book.id, reader));
      assert.equal((await catalog.findEditions(own.book.id, reader)).length, 1);

      assert.equal(await catalog.findByIsbn(PAPERBACK, stranger), undefined);
      assert.equal(await catalog.findBook(own.book.id, stranger), undefined);
      assert.deepEqual(await catalog.findEditions(own.book.id, stranger), []);
      assert.deepEqual(await search('cuentos', stranger), []);
    });

    test('shows everybody the common ones', async () => {
      const common = write('Cuentos', PAPERBACK);
      await addManual(common);

      assert.ok((await catalog.findByIsbn(PAPERBACK, stranger))?.book.isEqualTo(common.book));
      assert.deepEqual(await search('cuentos', stranger), ['Cuentos']);
    });

    test('lets each reader describe the same ISBN, and prefers what they wrote', async () => {
      await addManual(write('Mío', PAPERBACK), reader);
      await addManual(write('Suyo', PAPERBACK), stranger);
      const { edition } = await add(PAPERBACK, duneMessiah);

      assert.equal(edition.title, 'El mesías de Dune');
      assert.equal((await catalog.findByIsbn(PAPERBACK, reader))?.edition.title, 'Mío');
      assert.equal((await catalog.findByIsbn(PAPERBACK, stranger))?.edition.title, 'Suyo');
      assert.equal(
        (await catalog.findByIsbn(PAPERBACK, UserId.generate()))?.edition.title,
        'El mesías de Dune',
      );
    });

    test('rejects the same ISBN twice, keeping nothing of the second', async () => {
      for (const owner of [reader, undefined]) {
        await addManual(write('Primero', PAPERBACK), owner);

        await assert.rejects(
          addManual(write('Segundo', PAPERBACK), owner),
          EditionAlreadyKnownException,
        );
        assert.deepEqual(await search('segundo'), []);
      }
    });

    test('searches them by words of their title or authors, whatever the accents', async () => {
      await addManual(write('El camión de las Ñoñerías', PAPERBACK), reader);
      await addManual(write('Sin código'), reader);
      await add(OLD_PAPERBACK, duneMessiah);

      assert.deepEqual(await search('CAMION'), ['El camión de las Ñoñerías']);
      assert.deepEqual(await search('perez  ñoñerias'), ['El camión de las Ñoñerías']);
      assert.deepEqual(await search('ana'), ['El camión de las Ñoñerías', 'Sin código']);
      assert.deepEqual(await search('camión pérez king'), []);
      assert.deepEqual(await search('dune'), []);
      assert.deepEqual(await search('%'), []);
      assert.deepEqual(await search(' '), []);
    });

    describe('and corrected later on', () => {
      const own = async (book: Book | undefined, userId: UserId, isbn?: Isbn) =>
        db
          .insertInto('ownedBook')
          .values({
            id: UserId.generate().toPrimitives(),
            userId: userId.toPrimitives(),
            bookId: book?.id.toPrimitives() ?? null,
            isbn: isbn?.toPrimitives() ?? null,
          })
          .execute();
      const ownedIsbns = async () =>
        (await db.selectFrom('ownedBook').select('isbn').execute()).map(({ isbn }) => isbn);

      test('changes its edition, also for those who own it', async () => {
        const { book, edition } = write('Cuentos', PAPERBACK);
        const usage = new KyselyBookUsage(uow, new EntryJournal(uow, new SystemClock()));
        await addManual({ book, edition }, reader);
        await own(book, reader, PAPERBACK);

        for (const isbn of [OLD_PAPERBACK, undefined, PAPERBACK]) {
          const corrected = new Book(book.id, { title: 'Cuentos del sur', authors: ['Ana'] });
          await uow.run(async () => {
            await usage.setEdition(book.id, undefined);
            await catalog.replaceManualBook(
              {
                book: corrected,
                edition: isbn && new Edition(isbn, book.id, { title: 'Cuentos del sur' }),
              },
              reader,
            );
            await usage.setEdition(book.id, isbn);
          });

          assert.deepEqual(await catalog.findBook(book.id, reader), corrected);
          assert.deepEqual(await ownedIsbns(), [isbn?.toPrimitives() ?? null]);
          assert.equal(
            (await catalog.findEditions(book.id, reader))[0]?.isbn.toPrimitives(),
            isbn?.toPrimitives(),
          );
        }
        assert.equal(await catalog.findByIsbn(PAPERBACK, stranger), undefined);
      });

      test('joins the entry already kept with its new edition, only for that reader', async () => {
        const { book, edition } = write('Cuentos', PAPERBACK);
        const usage = new KyselyBookUsage(uow, new EntryJournal(uow, new SystemClock()));
        await addManual({ book, edition });
        await own(book, reader, PAPERBACK);
        await own(undefined, reader, OLD_PAPERBACK);
        await own(undefined, stranger, OLD_PAPERBACK);

        await uow.run(async () => {
          await usage.setEdition(book.id, undefined);
          await catalog.replaceManualBook(
            { book, edition: new Edition(OLD_PAPERBACK, book.id, { title: 'Cuentos' }) },
            undefined,
          );
          await usage.setEdition(book.id, OLD_PAPERBACK);
        });

        const rows = await db
          .selectFrom('ownedBook')
          .select(['userId', 'bookId', 'isbn'])
          .execute();
        const isbn = OLD_PAPERBACK.toPrimitives();
        assert.deepEqual(
          new Set(rows),
          new Set([
            { userId: reader.toPrimitives(), bookId: book.id.toPrimitives(), isbn },
            { userId: stranger.toPrimitives(), bookId: null, isbn },
          ]),
        );
        const journal = await db
          .selectFrom('syncEntry')
          .select(['key', 'state'])
          .where('userId', '=', reader.toPrimitives())
          .execute();
        const kept = journal.filter(
          ({ state }) => (state as { isKept: { value: boolean } }).isKept.value,
        );
        assert.deepEqual(
          kept.map(({ key }) => key),
          [`owned:isbn:${isbn}`],
        );
      });

      test('keeps one entry when its edition is no longer known', async () => {
        const { book, edition } = write('Cuentos', PAPERBACK);
        const usage = new KyselyBookUsage(uow, new EntryJournal(uow, new SystemClock()));
        await addManual({ book, edition }, reader);
        await own(book, reader);
        await own(book, reader, PAPERBACK);

        await usage.setEdition(book.id, undefined);

        assert.deepEqual(await ownedIsbns(), [null]);
      });

      test('is removed along with its entries', async () => {
        const { book, edition } = write('Cuentos', PAPERBACK);
        const usage = new KyselyBookUsage(uow, new EntryJournal(uow, new SystemClock()));
        await addManual({ book, edition });
        await own(book, reader, PAPERBACK);

        assert.ok(!(await usage.isUsedByOthers(book.id, reader)));
        assert.ok(await usage.isUsedByOthers(book.id, stranger));

        await uow.run(async () => {
          await usage.remove(book.id);
          await catalog.removeManualBook(book.id);
        });
        assert.deepEqual(await countRows(), { books: 0, editions: 0 });
      });

      test('is still used by those who read it, even if they no longer own it', async () => {
        const { book, edition } = write('Guía');
        const usage = new KyselyBookUsage(uow, new EntryJournal(uow, new SystemClock()));
        await addManual({ book, edition });
        await db
          .insertInto('reading')
          .values({
            id: UserId.generate().toPrimitives(),
            userId: reader.toPrimitives(),
            bookId: book.id.toPrimitives(),
            isFinished: true,
            startedOn: null,
            finishedOn: null,
          })
          .execute();

        assert.ok(!(await usage.isUsedByOthers(book.id, reader)));
        assert.ok(await usage.isUsedByOthers(book.id, stranger));
      });

      test('is told apart from those of a provider', async () => {
        const mine = write('Cuentos');
        const common = write('Guía');
        await addManual(mine, reader);
        await addManual(common);
        const { book } = await add(PAPERBACK, duneMessiah);

        assert.ok((await catalog.findManualBook(mine.book.id))?.ownerId?.isEqualTo(reader));
        assert.equal((await catalog.findManualBook(common.book.id))?.ownerId, undefined);
        assert.equal(await catalog.findManualBook(book.id), undefined);
      });
    });

    test('forgets the private ones along with the account, even if they are owned', async () => {
      const leaving = UserId.generate();
      await addUser(db, leaving);
      const own = write('Cuentos', PAPERBACK);
      await addManual(own, leaving);
      await db
        .insertInto('ownedBook')
        .values({
          id: UserId.generate().toPrimitives(),
          userId: leaving.toPrimitives(),
          bookId: own.book.id.toPrimitives(),
          isbn: PAPERBACK.toPrimitives(),
        })
        .execute();

      await db.deleteFrom('user').where('id', '=', leaving.toPrimitives()).execute();

      assert.deepEqual(await countRows(), { books: 0, editions: 0 });
    });
  });
});

async function addUser(db: Kysely<Database>, user: UserId): Promise<void> {
  const id = user.toPrimitives();

  await db
    .insertInto('user')
    .values({
      id,
      name: id,
      email: `${id}@no-email.invalid`,
      emailVerified: false,
      role: 'reader',
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .execute();
}
