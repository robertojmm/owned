import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import type { Kysely } from 'kysely';

import { BookReference, OwnedBook, WantedBook } from '@owned/collection-domain';
import type { Database } from '@owned/database';
import { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { BookId, Isbn, UserId } from '@owned/shared-kernel';
import { EntryJournal } from '@owned/sync-journal';
import { SystemClock } from '@owned/system-clock';

import { createDatabase } from '../test-support/database';
import { KyselyBookDirectory } from './kysely-book-directory';
import { KyselyCollectionRepository } from './kysely-collection.repository';
import { KyselyPendingBooksReader } from './kysely-pending-books-reader';
import { KyselyShelfReader } from './kysely-shelf-reader';

const DUNE = BookId.generate();
const IT = BookId.generate();
const PAPERBACK = Isbn.fromString('9788468471525');
const reader = UserId.generate();
const stranger = UserId.generate();

const dune = new BookReference({ bookId: DUNE });
const paperback = new BookReference({ bookId: DUNE, isbn: PAPERBACK });
const it = new BookReference({ bookId: IT });
const pending = new BookReference({ isbn: PAPERBACK });
const anotherPending = new BookReference({ isbn: Isbn.fromString('9788491677161') });
const mismatched = new BookReference({ bookId: IT, isbn: PAPERBACK });

describe('The collection in the database', () => {
  let db: Kysely<Database>;
  let collection: KyselyCollectionRepository;
  let directory: KyselyBookDirectory;

  const keep = (userId: UserId, entry: OwnedBook | WantedBook) =>
    collection.apply(userId, {
      entry,
      hasChanged: true,
      ownedBooksToRemove: [],
      wantedBooksToRemove: [],
    });

  before(async () => {
    db = await createDatabase();
    const uow = new KyselyUnitOfWork(db);
    collection = new KyselyCollectionRepository(uow, new EntryJournal(uow, new SystemClock()));
    directory = new KyselyBookDirectory(uow);

    await db
      .insertInto('book')
      .values([
        { id: DUNE.toPrimitives(), title: 'Dune', authors: ['Frank Herbert'] },
        { id: IT.toPrimitives(), title: 'It', authors: ['Stephen King'] },
      ])
      .execute();
    await db
      .insertInto('edition')
      .values({
        isbn: PAPERBACK.toPrimitives(),
        bookId: DUNE.toPrimitives(),
        title: 'Dune',
        subtitle: null,
        publisher: null,
        publishedYear: null,
        language: null,
        coverUrl: null,
      })
      .execute();
  });

  beforeEach(async () => {
    await db.deleteFrom('user').execute();

    for (const user of [reader, stranger]) {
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
  });

  after(() => db?.destroy());

  test('gives back what was added, with and without its edition', async () => {
    const owned = [OwnedBook.create(dune), OwnedBook.create(paperback)];
    const wanted = WantedBook.create(paperback);
    for (const book of owned) {
      await keep(reader, book);
    }
    await keep(reader, wanted);

    const found = await collection.findByBook(reader, dune);

    assert.equal(found.ownedBooks.length, 2);
    assert.ok(found.ownedBooks.every(book => owned.some(added => added.isEqualTo(book))));
    assert.ok(found.ownedBooks.some(book => book.reference.isSameEditionAs(paperback)));
    assert.ok(found.wantedBooks[0].isEqualTo(wanted));
    assert.ok(found.wantedBooks[0].isSpecificEdition);
  });

  test('keeps each book once', async () => {
    for (const reference of [paperback, dune, anotherPending]) {
      const id = await keep(reader, OwnedBook.create(reference));

      assert.ok((await keep(reader, OwnedBook.create(reference))).isEqualTo(id));
      assert.equal((await collection.findByBook(reader, reference)).ownedBooks.length, 1);
      await collection.removeOwnedBook(reader, id);
    }
  });

  test('completes a book without changing its id nor its label, or forgetting it later', async () => {
    const label = { title: 'Duna' };
    const id = await keep(reader, OwnedBook.create(pending, label));

    for (const reference of [paperback, pending]) {
      assert.ok((await keep(reader, OwnedBook.create(reference))).isEqualTo(id));
      const { ownedBooks } = await collection.findByBook(reader, pending);
      assert.deepEqual(
        ownedBooks.map(({ reference }) => reference.toPrimitives()),
        [paperback.toPrimitives()],
      );
    }
    const rows = await db.selectFrom('ownedBook').select('labelTitle').execute();
    assert.deepEqual(rows, [{ labelTitle: label.title }]);
  });

  test('keeps readers and books apart', async () => {
    const owned = OwnedBook.create(paperback);
    await keep(reader, owned);
    await collection.removeOwnedBook(stranger, owned.id);

    assert.equal((await collection.findByBook(reader, dune)).ownedBooks.length, 1);
    assert.equal((await collection.findByBook(stranger, dune)).ownedBooks.length, 0);
    assert.equal((await collection.findByBook(reader, it)).ownedBooks.length, 0);
  });

  test('removes books from their own list only', async () => {
    const owned = OwnedBook.create(paperback);
    const wanted = WantedBook.create(paperback);
    await keep(reader, owned);
    await keep(reader, wanted);

    await collection.removeWantedBook(reader, wanted.id);
    await collection.removeWantedBook(reader, owned.id);

    const found = await collection.findByBook(reader, dune);
    assert.equal(found.ownedBooks.length, 1);
    assert.equal(found.wantedBooks.length, 0);
  });

  test('disappears along with the account', async () => {
    await keep(reader, OwnedBook.create(paperback));
    await db.deleteFrom('user').where('id', '=', reader.toPrimitives()).execute();

    assert.deepEqual(await db.selectFrom('ownedBook').selectAll().execute(), []);
  });

  test('knows the books and the editions of the catalog', async () => {
    assert.ok(await directory.isKnown(dune, reader));
    assert.ok(await directory.isKnown(paperback, reader));
    assert.ok(!(await directory.isKnown(new BookReference({ bookId: BookId.generate() }), reader)));
    assert.ok(!(await directory.isKnown(mismatched, reader)));
  });

  test('never takes an edition of another book', async () => {
    await assert.rejects(keep(reader, OwnedBook.create(mismatched)), /owned_book_edition_fkey/);
  });

  test('keeps books with just their ISBN until they are identified', async () => {
    const owned = OwnedBook.create(pending);
    const wanted = WantedBook.create(pending);
    await keep(reader, owned);
    await keep(reader, wanted);
    await keep(reader, OwnedBook.create(dune));

    const found = await collection.findPending(reader);
    assert.deepEqual(
      found.ownedBooks.map(({ id }) => id),
      [owned.id],
    );
    assert.ok(!found.ownedBooks[0].reference.isIdentified);
    assert.deepEqual(
      found.wantedBooks.map(({ id }) => id),
      [wanted.id],
    );
    assert.deepEqual((await collection.findPending(stranger)).ownedBooks, []);

    assert.equal((await collection.findByBook(reader, pending)).ownedBooks.length, 1);
    assert.equal((await collection.findByBook(reader, paperback)).ownedBooks.length, 2);
    assert.equal((await collection.findByBook(reader, dune)).ownedBooks.length, 1);
  });

  test('finds the pending books of everybody, each once', async () => {
    const pendingBooks = new KyselyPendingBooksReader(new KyselyUnitOfWork(db));
    assert.deepEqual(await pendingBooks.findIsbns(), []);

    await keep(reader, OwnedBook.create(pending));
    await keep(reader, WantedBook.create(pending));
    await keep(stranger, WantedBook.create(pending));
    await keep(stranger, OwnedBook.create(dune));

    assert.deepEqual(await pendingBooks.findIsbns(), [PAPERBACK]);
    const readers = await pendingBooks.findReaders(PAPERBACK);
    assert.deepEqual(
      readers.map(id => id.toPrimitives()).sort(),
      [reader.toPrimitives(), stranger.toPrimitives()].sort(),
    );
    assert.deepEqual(await pendingBooks.findReaders(Isbn.fromString('9788491677161')), []);
  });

  test('lists everything with its details, the newest first', async () => {
    const shelves = new KyselyShelfReader(new KyselyUnitOfWork(db));
    const label = { title: 'Duna', coverUrl: 'https://covers.example/1.jpg' };
    const entries = [
      OwnedBook.create(anotherPending),
      OwnedBook.create(paperback),
      OwnedBook.create(dune, label),
    ];
    for (const [position, entry] of entries.entries()) {
      await keep(reader, entry);
      await db
        .updateTable('ownedBook')
        .set({ createdAt: new Date(Date.UTC(2026, 0, 1, 0, 0, position)) })
        .where('id', '=', entry.id.toPrimitives())
        .execute();
    }

    const found = await shelves.findNewestFirst('owned', reader);

    assert.deepEqual(
      found.map(({ id }) => id),
      entries.map(({ id }) => id.toPrimitives()).reverse(),
    );
    assert.deepEqual(found[0].label, label);
    assert.deepEqual(found[0].book?.authors, ['Frank Herbert']);
    assert.equal(found[0].edition, undefined);
    assert.equal(found[1].edition?.title, 'Dune');
    assert.equal(found[2].book, undefined);
    assert.equal(found[2].isbn, anotherPending.toPrimitives().isbn);
    assert.deepEqual(await shelves.findNewestFirst('wanted', reader), []);
    assert.deepEqual(await shelves.findNewestFirst('owned', stranger), []);
  });

  test('does not know the private books of others', async () => {
    const secret = BookId.generate();
    await db
      .insertInto('book')
      .values({
        id: secret.toPrimitives(),
        title: 'Diario',
        authors: [],
        ownerId: reader.toPrimitives(),
      })
      .execute();
    const reference = new BookReference({ bookId: secret });

    assert.ok(await directory.isKnown(reference, reader));
    assert.ok(!(await directory.isKnown(reference, stranger)));
  });

  test('finds the books of many editions, preferring those made by the reader', async () => {
    const own = BookId.generate();
    await db
      .insertInto('book')
      .values({
        id: own.toPrimitives(),
        title: 'Duna',
        authors: [],
        ownerId: reader.toPrimitives(),
      })
      .execute();
    await db
      .insertInto('edition')
      .values({
        isbn: PAPERBACK.toPrimitives(),
        bookId: own.toPrimitives(),
        title: 'Duna',
        subtitle: null,
        publisher: null,
        publishedYear: null,
        language: null,
        coverUrl: null,
        ownerId: reader.toPrimitives(),
      })
      .execute();
    const isbns = [PAPERBACK, Isbn.fromString('9788497596671')];

    assert.deepEqual(
      [...(await directory.findBookIds(isbns, reader))].map(([isbn, id]) => [
        isbn,
        id.toPrimitives(),
      ]),
      [[PAPERBACK.toPrimitives(), own.toPrimitives()]],
    );
    assert.deepEqual(
      [...(await directory.findBookIds(isbns, stranger))].map(([isbn, id]) => [
        isbn,
        id.toPrimitives(),
      ]),
      [[PAPERBACK.toPrimitives(), DUNE.toPrimitives()]],
    );
    assert.equal((await directory.findBookIds([], reader)).size, 0);
  });
});
