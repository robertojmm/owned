import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import { BookReference, OwnedBook } from '@owned/collection-domain';
import { NotFoundException } from '@owned/domain-driven-design-application';
import { BookId, UserId } from '@owned/shared-kernel';

import { AlreadyOwnedException } from '../exceptions/already-owned.exception';
import { CheckBookQuery } from '../queries/check-book.query';
import { ListPendingBooksQuery } from '../queries/list-pending-books.query';
import {
  FakeBookDirectory,
  FakeIdentificationQueue,
  FakeUnitOfWork,
  InMemoryCollectionRepository,
} from '../test-support/fakes';
import { AddOwnedBookUseCase } from './add-owned-book.use-case';
import { AddWantedBookUseCase } from './add-wanted-book.use-case';
import { RemoveOwnedBookUseCase } from './remove-owned-book.use-case';
import { RemoveWantedBookUseCase } from './remove-wanted-book.use-case';

const userId = UserId.generate().toPrimitives();
const bookId = BookId.generate().toPrimitives();

const dune = { userId, bookId };
const paperback = { userId, bookId, isbn: '9788468471525' };
const pending = { userId, isbn: paperback.isbn };
const illustrated = { userId, bookId, isbn: '9788491677161' };

describe('The collection of a reader', () => {
  let collection: InMemoryCollectionRepository;
  let directory: FakeBookDirectory;
  let own: AddOwnedBookUseCase;
  let want: AddWantedBookUseCase;
  let check: CheckBookQuery;
  let identification: FakeIdentificationQueue;

  beforeEach(() => {
    const uow = new FakeUnitOfWork();
    collection = new InMemoryCollectionRepository();
    directory = new FakeBookDirectory();
    identification = new FakeIdentificationQueue();
    own = new AddOwnedBookUseCase(collection, directory, uow, identification);
    want = new AddWantedBookUseCase(collection, directory, uow, identification);
    check = new CheckBookQuery(collection);
  });

  test('starts empty', async () => {
    assert.deepEqual(await check.execute(paperback), {
      ownership: 'not-owned',
      isWanted: false,
      formats: [],
      ownedBooks: [],
      wantedBooks: [],
    });
  });

  test('asks to identify only the books kept with just their ISBN', async () => {
    await own.execute(paperback);
    await want.execute(dune).catch(() => undefined);
    assert.deepEqual(identification.requests, []);

    const { isbn } = illustrated;
    await want.execute({ userId, isbn });
    await own.execute({ userId, isbn });

    assert.deepEqual(identification.requests, [
      { isbns: [isbn], delayInSeconds: 60 },
      { isbns: [isbn], delayInSeconds: 60 },
    ]);
  });

  test('keeps a book in paper unless told, and changes its formats', async () => {
    const { id } = await own.execute(paperback);
    assert.deepEqual((await check.execute(paperback)).formats, ['paper']);

    const again = await own.execute({ ...paperback, formats: ['ebook', 'paper'] });
    assert.equal(again.id, id);
    assert.deepEqual((await check.execute(illustrated)).formats, ['paper', 'ebook']);

    await own.execute({ ...paperback, formats: ['ebook'] });
    assert.deepEqual((await check.execute(paperback)).formats, ['ebook']);
  });

  test('refuses a book kept in no format', async () => {
    await assert.rejects(own.execute({ ...paperback, formats: [] }));
  });

  test('tells which editions are owned', async () => {
    const { id } = await own.execute(paperback);

    assert.equal((await check.execute(paperback)).ownership, 'this-edition');
    const other = await check.execute(illustrated);
    assert.equal(other.ownership, 'another-edition');
    assert.deepEqual(other.ownedBooks, [{ id, isbn: paperback.isbn, formats: ['paper'] }]);
  });

  test('takes a book without its edition', async () => {
    await own.execute(dune);

    assert.equal((await check.execute(paperback)).ownership, 'unknown-edition');
  });

  test('completes a book once its edition is known', async () => {
    await own.execute(dune);
    const { id } = await own.execute(paperback);

    const result = await check.execute(illustrated);
    assert.equal(result.ownership, 'another-edition');
    assert.deepEqual(result.ownedBooks, [{ id, isbn: paperback.isbn, formats: ['paper'] }]);
  });

  test('keeps every edition that is added', async () => {
    await own.execute(paperback);
    await own.execute(illustrated);

    assert.equal((await check.execute(dune)).ownedBooks.length, 2);
  });

  test('does not add a book without its edition when one is already known', async () => {
    await own.execute(paperback);

    await assert.rejects(own.execute(dune), AlreadyOwnedException);
    assert.equal(collection.size, 1);
  });

  test('keeps a book once, however many times it is added', async () => {
    const first = await own.execute(paperback);
    const second = await own.execute({ ...paperback, isbn: '978-84-684-7152-5' });

    assert.deepEqual(second, first);
    assert.equal(collection.size, 1);
  });

  test('keeps a book once even if its edition was corrected after adding it', async () => {
    const entry = OwnedBook.create(BookReference.fromPrimitives(paperback));
    await collection.apply(UserId.fromString(userId), {
      entry,
      hasChanged: true,
      ownedBooksToRemove: [],
      wantedBooksToRemove: [],
    });

    assert.equal((await own.execute(paperback)).id, entry.id.toPrimitives());
    assert.equal(collection.size, 1);
  });

  test('is not shared among readers', async () => {
    const { id } = await own.execute(paperback);
    const stranger = UserId.generate().toPrimitives();

    const result = await check.execute({ ...paperback, userId: stranger });
    await new RemoveOwnedBookUseCase(collection).execute({ userId: stranger, id });

    assert.equal(result.ownership, 'not-owned');
    assert.equal((await check.execute(paperback)).ownership, 'this-edition');
  });

  describe('adding an owned book', () => {
    test('removes the wishes it fulfils', async () => {
      await want.execute(dune);
      await want.execute(paperback);

      await own.execute(paperback);

      assert.deepEqual((await check.execute(paperback)).wantedBooks, []);
    });

    test('keeps the wishes for other editions', async () => {
      const { id } = await want.execute(illustrated);

      await own.execute(paperback);

      const result = await check.execute(illustrated);
      assert.equal(result.ownership, 'another-edition');
      assert.ok(result.isWanted);
      assert.deepEqual(result.wantedBooks, [{ id, isbn: illustrated.isbn }]);
    });
  });

  describe('wanting a book', () => {
    test('is allowed in another edition than the owned one', async () => {
      await own.execute(paperback);
      await want.execute(illustrated);

      assert.ok((await check.execute(illustrated)).isWanted);
    });

    test('is not allowed when it is already owned', async () => {
      await own.execute(paperback);

      await assert.rejects(want.execute(paperback), AlreadyOwnedException);
      await assert.rejects(want.execute(dune), AlreadyOwnedException);
    });
  });

  test('forgets what is removed, even twice', async () => {
    const owned = await own.execute(paperback);
    const wanted = await want.execute(illustrated);

    for (let count = 0; count < 2; count++) {
      await new RemoveOwnedBookUseCase(collection).execute({ userId, id: owned.id });
      await new RemoveWantedBookUseCase(collection).execute({ userId, id: wanted.id });
    }

    assert.equal(collection.size, 0);
  });

  describe('a book with just its ISBN', () => {
    test('is kept even if nobody knows it, and waits to be identified', async () => {
      directory.areAllKnown = false;
      const { id } = await own.execute(pending);

      const query = new ListPendingBooksQuery(collection);
      assert.deepEqual(await query.execute({ userId }), {
        ownedBooks: [{ id, isbn: paperback.isbn, formats: ['paper'] }],
        wantedBooks: [],
      });
      assert.equal((await check.execute(pending)).ownership, 'this-edition');
      assert.equal((await check.execute(paperback)).ownership, 'this-edition');
      assert.equal((await check.execute(illustrated)).ownership, 'not-owned');
    });

    test('is completed once it is identified, along with the one lacking its edition', async () => {
      const { id } = await own.execute(pending);
      await own.execute(dune);
      assert.equal((await own.execute(paperback)).id, id);

      assert.deepEqual((await check.execute(paperback)).ownedBooks, [
        { id, isbn: paperback.isbn, formats: ['paper'] },
      ]);
      assert.equal(collection.size, 1);
    });

    test('is completed in the wish list too', async () => {
      const { id } = await want.execute(pending);
      assert.equal((await want.execute(paperback)).id, id);

      assert.deepEqual((await check.execute(paperback)).wantedBooks, [
        { id, isbn: paperback.isbn },
      ]);
      assert.equal(collection.size, 1);
    });

    test('fulfils the wish for its edition, and cannot be wanted any more', async () => {
      await want.execute(paperback);
      await own.execute(pending);

      assert.deepEqual((await check.execute(paperback)).wantedBooks, []);
      await assert.rejects(want.execute(pending), AlreadyOwnedException);
    });
  });

  test('does not take books nobody knows', async () => {
    directory.areAllKnown = false;

    await assert.rejects(own.execute(paperback), NotFoundException);
    await assert.rejects(want.execute(dune), NotFoundException);
    assert.equal(collection.size, 0);
  });
});
