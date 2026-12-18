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
const mismatched = new BookReference({ bookId: IT, isbn: PAPERBACK });

describe('The collection in the database', () => {
  let db: Kysely<Database>;
  let collection: KyselyCollectionRepository;
  let directory: KyselyBookDirectory;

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
    const owned = [OwnedBook.create(reader, dune), OwnedBook.create(reader, paperback)];
    const wanted = WantedBook.create(reader, paperback);
    for (const book of owned) {
      await collection.addOwnedBook(reader, book);
    }
    await collection.addWantedBook(reader, wanted);

    const found = await collection.findByBook(reader, dune);

    assert.equal(found.ownedBooks.length, 2);
    assert.ok(found.ownedBooks.every(book => owned.some(added => added.isEqualTo(book))));
    assert.ok(found.ownedBooks.some(book => book.reference.isSameEditionAs(paperback)));
    assert.ok(found.wantedBooks[0].isEqualTo(wanted));
    assert.ok(found.wantedBooks[0].isSpecificEdition);
  });

  test('keeps each book once', async () => {
    await collection.addOwnedBook(reader, OwnedBook.create(reader, paperback));
    await collection.addOwnedBook(reader, OwnedBook.create(reader, paperback));

    assert.equal((await collection.findByBook(reader, dune)).ownedBooks.length, 1);
  });

  test('keeps readers and books apart', async () => {
    const owned = OwnedBook.create(reader, paperback);
    await collection.addOwnedBook(reader, owned);
    await collection.removeOwnedBook(stranger, owned.id);

    assert.equal((await collection.findByBook(reader, dune)).ownedBooks.length, 1);
    assert.equal((await collection.findByBook(stranger, dune)).ownedBooks.length, 0);
    assert.equal((await collection.findByBook(reader, it)).ownedBooks.length, 0);
  });

  test('removes books from their own list only', async () => {
    const owned = OwnedBook.create(reader, paperback);
    const wanted = WantedBook.create(reader, paperback);
    await collection.addOwnedBook(reader, owned);
    await collection.addWantedBook(reader, wanted);

    await collection.removeWantedBook(reader, wanted.id);
    await collection.removeWantedBook(reader, owned.id);

    const found = await collection.findByBook(reader, dune);
    assert.equal(found.ownedBooks.length, 1);
    assert.equal(found.wantedBooks.length, 0);
  });

  test('disappears along with the account', async () => {
    await collection.addOwnedBook(reader, OwnedBook.create(reader, paperback));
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
    await assert.rejects(
      collection.addOwnedBook(reader, OwnedBook.create(reader, mismatched)),
      /owned_book_edition_fkey/,
    );
  });

  test('keeps books with just their ISBN until they are identified', async () => {
    const owned = OwnedBook.create(reader, pending);
    const wanted = WantedBook.create(reader, pending);
    await collection.addOwnedBook(reader, owned);
    await collection.addWantedBook(reader, wanted);
    await collection.addOwnedBook(reader, OwnedBook.create(reader, dune));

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

    await collection.addOwnedBook(reader, OwnedBook.create(reader, pending));
    await collection.addWantedBook(reader, WantedBook.create(reader, pending));
    await collection.addWantedBook(stranger, WantedBook.create(stranger, pending));
    await collection.addOwnedBook(stranger, OwnedBook.create(stranger, dune));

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
      OwnedBook.create(reader, pending),
      OwnedBook.create(reader, paperback),
      OwnedBook.create(reader, dune, label),
    ];
    for (const [position, entry] of entries.entries()) {
      await collection.addOwnedBook(reader, entry);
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
    assert.equal(found[2].isbn, PAPERBACK.toPrimitives());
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
