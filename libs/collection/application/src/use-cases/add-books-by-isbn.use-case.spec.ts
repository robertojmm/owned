import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import { BookId, UserId } from '@owned/shared-kernel';

import { CheckBookQuery } from '../queries/check-book.query';
import { ListPendingBooksQuery } from '../queries/list-pending-books.query';
import {
  FakeBookDirectory,
  FakeIdentificationQueue,
  FakeUnitOfWork,
  InMemoryCollectionRepository,
} from '../test-support/fakes';
import { AddBooksByIsbnUseCase } from './add-books-by-isbn.use-case';
import { AddWantedBookUseCase } from './add-wanted-book.use-case';

const userId = UserId.generate().toPrimitives();
const DUNE = BookId.generate();
const PAPERBACK = '9788468471525';
const UNKNOWN = '9788497596671';
const ANOTHER_UNKNOWN = '9788491677161';

describe('Adding many books by ISBN', () => {
  let collection: InMemoryCollectionRepository;
  let directory: FakeBookDirectory;
  let identification: FakeIdentificationQueue;
  let addMany: AddBooksByIsbnUseCase;
  let check: CheckBookQuery;

  beforeEach(() => {
    const uow = new FakeUnitOfWork();
    collection = new InMemoryCollectionRepository();
    directory = new FakeBookDirectory();
    directory.editions.set(PAPERBACK, DUNE);
    identification = new FakeIdentificationQueue();
    addMany = new AddBooksByIsbnUseCase(collection, directory, uow, identification);
    check = new CheckBookQuery(collection);
  });

  test('adds the books the catalog knows and leaves the rest to be identified', async () => {
    const results = await addMany.execute({
      userId,
      list: 'owned',
      isbns: [PAPERBACK, UNKNOWN, ANOTHER_UNKNOWN],
    });

    assert.deepEqual(
      results.map(({ isbn, status }) => [isbn, status]),
      [
        [PAPERBACK, 'added'],
        [UNKNOWN, 'pending'],
        [ANOTHER_UNKNOWN, 'pending'],
      ],
    );
    assert.equal((await check.execute({ userId, isbn: PAPERBACK })).ownership, 'this-edition');
    const pending = await new ListPendingBooksQuery(collection).execute({ userId });
    assert.deepEqual(
      pending.ownedBooks.map(({ isbn }) => isbn),
      [UNKNOWN, ANOTHER_UNKNOWN],
    );
    assert.deepEqual(identification.requests, [
      { isbns: [UNKNOWN, ANOTHER_UNKNOWN], delayInSeconds: 0 },
    ]);
  });

  test('keeps each book once, however it is written', async () => {
    const results = await addMany.execute({
      userId,
      list: 'owned',
      isbns: [UNKNOWN, '978-84-9759-667-1', '8497596676', 'not an isbn', UNKNOWN],
    });

    assert.deepEqual(
      results.map(({ status }) => status),
      ['pending', 'pending', 'pending', 'invalid', 'pending'],
    );
    assert.equal(new Set(results.flatMap(result => ('id' in result ? [result.id] : []))).size, 1);
    assert.equal(collection.size, 1);
    assert.deepEqual(identification.requests, [{ isbns: [UNKNOWN], delayInSeconds: 0 }]);
  });

  test('can be sent again without repeating anything', async () => {
    const first = await addMany.execute({ userId, list: 'owned', isbns: [PAPERBACK, UNKNOWN] });
    const second = await addMany.execute({ userId, list: 'owned', isbns: [PAPERBACK, UNKNOWN] });

    assert.deepEqual(second, first);
    assert.equal(collection.size, 2);
  });

  test('tells which wishes are already owned, and takes the wishes away when owning them', async () => {
    await addMany.execute({ userId, list: 'owned', isbns: [PAPERBACK] });

    const wishes = await addMany.execute({ userId, list: 'wanted', isbns: [PAPERBACK, UNKNOWN] });
    assert.deepEqual(
      wishes.map(({ status }) => status),
      ['already-owned', 'pending'],
    );

    directory.editions.set(UNKNOWN, BookId.generate());
    await addMany.execute({ userId, list: 'owned', isbns: [UNKNOWN] });
    assert.equal((await check.execute({ userId, isbn: UNKNOWN })).isWanted, false);
  });

  test('asks for nothing when every book is known', async () => {
    await addMany.execute({ userId, list: 'wanted', isbns: [PAPERBACK] });

    assert.deepEqual(identification.requests, []);
  });

  test('turns a wish kept with just its ISBN into the known book', async () => {
    const want = new AddWantedBookUseCase(
      collection,
      directory,
      new FakeUnitOfWork(),
      identification,
    );
    await want.execute({ userId, isbn: UNKNOWN });
    directory.editions.set(UNKNOWN, DUNE);

    const [result] = await addMany.execute({ userId, list: 'wanted', isbns: [UNKNOWN] });

    assert.equal(result.status, 'added');
    const pending = await new ListPendingBooksQuery(collection).execute({ userId });
    assert.deepEqual(pending.wantedBooks, []);
    assert.equal((await check.execute({ userId, isbn: UNKNOWN })).wantedBooks.length, 1);
  });
});
