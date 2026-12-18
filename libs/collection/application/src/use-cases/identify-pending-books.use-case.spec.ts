import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import { BookReference } from '@owned/collection-domain';
import { UnavailableException } from '@owned/domain-driven-design-application';
import { BookId, Isbn, UserId } from '@owned/shared-kernel';

import {
  FakeBookDirectory,
  FakeBookIdentifier,
  FakeIdentificationQueue,
  FakeUnitOfWork,
  InMemoryCollectionRepository,
  InMemoryPendingBooksReader,
} from '../test-support/fakes';
import { AddOwnedBookUseCase } from './add-owned-book.use-case';
import { AddWantedBookUseCase } from './add-wanted-book.use-case';
import { IdentifyPendingBooksUseCase } from './identify-pending-books.use-case';
import { RequeuePendingBooksUseCase } from './requeue-pending-books.use-case';

const ana = UserId.generate();
const luis = UserId.generate();
const DUNE = '9788466356961';
const IT = '9788497596671';
const EMMA = '9788468471525';
const duneId = BookId.generate();
const emmaId = BookId.generate();

describe('Identifying pending books', () => {
  let collection: InMemoryCollectionRepository;
  let identifier: FakeBookIdentifier;
  let queue: FakeIdentificationQueue;
  let own: AddOwnedBookUseCase;
  let want: AddWantedBookUseCase;
  let identify: IdentifyPendingBooksUseCase;
  let requeue: RequeuePendingBooksUseCase;
  let pauses: number[];

  const keep = (useCase: AddOwnedBookUseCase | AddWantedBookUseCase, user: UserId, isbn: string) =>
    useCase.execute({ userId: user.toPrimitives(), isbn });

  const pendingIsbns = async (user: UserId) => {
    const { ownedBooks, wantedBooks } = await collection.findPending(user);

    return [...ownedBooks, ...wantedBooks].map(({ reference }) => reference.toPrimitives().isbn);
  };

  const findDune = (user: UserId) =>
    collection.findByBook(user, new BookReference({ isbn: Isbn.fromString(DUNE) }));

  beforeEach(() => {
    const uow = new FakeUnitOfWork();
    const directory = new FakeBookDirectory();
    collection = new InMemoryCollectionRepository();
    const pendingBooks = new InMemoryPendingBooksReader(collection, [ana, luis]);
    identifier = new FakeBookIdentifier();
    identifier.books.set(DUNE, duneId).set(EMMA, emmaId);
    const ignored = new FakeIdentificationQueue();
    own = new AddOwnedBookUseCase(collection, directory, uow, ignored);
    want = new AddWantedBookUseCase(collection, directory, uow, ignored);
    queue = new FakeIdentificationQueue();
    pauses = [];
    identify = new IdentifyPendingBooksUseCase(
      pendingBooks,
      identifier,
      collection,
      own,
      want,
      queue,
      uow,
      async timeInMs => pauses.push(timeInMs),
    );
    requeue = new RequeuePendingBooksUseCase(pendingBooks, queue);
  });

  test('completes the book of every reader who kept it', async () => {
    const { id: idOfAna } = await keep(own, ana, DUNE);
    const { id: idOfLuis } = await keep(want, luis, DUNE);

    await identify.execute({ isbns: [DUNE], attempt: 1 });

    const reference = { bookId: duneId.toPrimitives(), isbn: DUNE };
    const ofAna = await findDune(ana);
    const ofLuis = await findDune(luis);
    assert.deepEqual(
      ofAna.ownedBooks.map(book => book.reference.toPrimitives()),
      [reference],
    );
    assert.deepEqual(
      ofLuis.wantedBooks.map(book => book.reference.toPrimitives()),
      [reference],
    );
    assert.deepEqual(ofLuis.ownedBooks, []);
    assert.equal(ofAna.ownedBooks[0].id.toPrimitives(), idOfAna);
    assert.equal(ofLuis.wantedBooks[0].id.toPrimitives(), idOfLuis);
  });

  test('goes on after a book that cannot be looked up, and asks for it again later', async () => {
    await keep(own, ana, IT);
    await keep(own, ana, DUNE);
    identifier.failures.set(IT, new UnavailableException('down'));

    await identify.execute({ isbns: [IT, DUNE], attempt: 1 });

    assert.deepEqual(await pendingIsbns(ana), [IT]);
    assert.deepEqual(queue.requests, [{ isbns: [IT], delayInSeconds: 60, attempt: 2 }]);
  });

  test('waits longer each time, and finally leaves it for the daily check', async () => {
    await keep(own, ana, IT);
    identifier.failures.set(IT, new UnavailableException('down'));

    for (const attempt of [1, 2, 3, 4]) {
      await identify.execute({ isbns: [IT], attempt });
    }

    assert.deepEqual(
      queue.requests.map(({ delayInSeconds }) => delayInSeconds),
      [60, 300, 1800],
    );
  });

  test('keeps a book that nobody knows, without asking again', async () => {
    await keep(own, ana, IT);

    await identify.execute({ isbns: [IT], attempt: 1 });

    assert.deepEqual(await pendingIsbns(ana), [IT]);
    assert.deepEqual(queue.requests, []);
  });

  test('leaves room for the requests of the readers', async () => {
    await keep(own, ana, DUNE);
    await keep(own, ana, IT);
    await keep(own, ana, EMMA);

    await identify.execute({ isbns: [DUNE, IT, EMMA], attempt: 1 });

    assert.deepEqual(pauses, [2000, 2000]);
  });

  test('does nothing the second time, as a job may run twice', async () => {
    await keep(own, ana, DUNE);
    await identify.execute({ isbns: [DUNE], attempt: 1 });
    identifier.asked.length = 0;

    await identify.execute({ isbns: [DUNE], attempt: 1 });

    assert.deepEqual(identifier.asked, []);
    assert.equal((await findDune(ana)).ownedBooks.length, 1);
  });

  test('does not bring back a book removed in the meantime', async () => {
    await keep(own, ana, DUNE);
    const findBookId = identifier.findBookId.bind(identifier);
    identifier.findBookId = async isbn => {
      for (const { id } of (await findDune(ana)).ownedBooks) {
        await collection.removeOwnedBook(ana, id);
      }

      return findBookId(isbn);
    };

    await identify.execute({ isbns: [DUNE], attempt: 1 });

    assert.deepEqual((await findDune(ana)).ownedBooks, []);
  });

  test('lets unexpected errors through, so that the whole job is repeated', async () => {
    await keep(own, ana, DUNE);
    identifier.failures.set(DUNE, new Error('database lost'));

    await assert.rejects(identify.execute({ isbns: [DUNE], attempt: 1 }), /database lost/);
  });

  test('once a day, asks for all those still pending', async () => {
    await requeue.execute();
    assert.deepEqual(queue.requests, []);

    await keep(own, ana, DUNE);
    await keep(want, luis, DUNE);
    await keep(want, luis, IT);
    await requeue.execute();

    assert.deepEqual(queue.requests, [{ isbns: [DUNE, IT], delayInSeconds: 0 }]);
  });
});
