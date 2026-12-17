import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import type { Kysely } from 'kysely';

import { BookReference, OwnedBook, WantedBook } from '@owned/collection-domain';
import type { Database } from '@owned/database';
import { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { BookId, Isbn, UserId } from '@owned/shared-kernel';

import { createDatabase } from '../test-support/database';
import { KyselyBookDirectory } from './kysely-book-directory';
import { KyselyCollectionRepository } from './kysely-collection.repository';

const DUNE = BookId.generate();
const IT = BookId.generate();
const PAPERBACK = Isbn.fromString('9788468471525');
const reader = UserId.generate();
const stranger = UserId.generate();

const dune = new BookReference({ bookId: DUNE });
const paperback = new BookReference({ bookId: DUNE, isbn: PAPERBACK });
const mismatched = new BookReference({ bookId: IT, isbn: PAPERBACK });

describe('The collection in the database', () => {
  let db: Kysely<Database>;
  let collection: KyselyCollectionRepository;
  let directory: KyselyBookDirectory;

  before(async () => {
    db = await createDatabase();
    const uow = new KyselyUnitOfWork(db);
    collection = new KyselyCollectionRepository(uow);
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

    const found = await collection.findByBook(reader, DUNE);

    assert.equal(found.ownedBooks.length, 2);
    assert.ok(found.ownedBooks.every(book => owned.some(added => added.isEqualTo(book))));
    assert.ok(found.ownedBooks.some(book => book.reference.isSameEditionAs(paperback)));
    assert.ok(found.wantedBooks[0].isEqualTo(wanted));
    assert.ok(found.wantedBooks[0].isSpecificEdition);
  });

  test('keeps each book once', async () => {
    await collection.addOwnedBook(reader, OwnedBook.create(reader, paperback));
    await collection.addOwnedBook(reader, OwnedBook.create(reader, paperback));

    assert.equal((await collection.findByBook(reader, DUNE)).ownedBooks.length, 1);
  });

  test('keeps readers and books apart', async () => {
    const owned = OwnedBook.create(reader, paperback);
    await collection.addOwnedBook(reader, owned);
    await collection.removeOwnedBook(stranger, owned.id);

    assert.equal((await collection.findByBook(reader, DUNE)).ownedBooks.length, 1);
    assert.equal((await collection.findByBook(stranger, DUNE)).ownedBooks.length, 0);
    assert.equal((await collection.findByBook(reader, IT)).ownedBooks.length, 0);
  });

  test('removes books from their own list only', async () => {
    const owned = OwnedBook.create(reader, paperback);
    const wanted = WantedBook.create(reader, paperback);
    await collection.addOwnedBook(reader, owned);
    await collection.addWantedBook(reader, wanted);

    await collection.removeWantedBook(reader, wanted.id);
    await collection.removeWantedBook(reader, owned.id);

    const found = await collection.findByBook(reader, DUNE);
    assert.equal(found.ownedBooks.length, 1);
    assert.equal(found.wantedBooks.length, 0);
  });

  test('disappears along with the account', async () => {
    await collection.addOwnedBook(reader, OwnedBook.create(reader, paperback));
    await db.deleteFrom('user').where('id', '=', reader.toPrimitives()).execute();

    assert.deepEqual(await db.selectFrom('ownedBook').selectAll().execute(), []);
  });

  test('knows the books and the editions of the catalog', async () => {
    assert.ok(await directory.isKnown(dune));
    assert.ok(await directory.isKnown(paperback));
    assert.ok(!(await directory.isKnown(new BookReference({ bookId: BookId.generate() }))));
    assert.ok(!(await directory.isKnown(mismatched)));
  });

  test('never takes an edition of another book', async () => {
    await assert.rejects(
      collection.addOwnedBook(reader, OwnedBook.create(reader, mismatched)),
      /owned_book_edition_fkey/,
    );
  });
});
