import { type MatchingEntries, type OwnedBook, type WantedBook } from '@owned/collection-domain';
import { UnitOfWork } from '@owned/domain-driven-design-application';
import type { Uuid } from '@owned/domain-driven-design-domain';
import type { BookId, UserId } from '@owned/shared-kernel';

import { BookDirectory } from '../ports/book-directory';
import { CollectionRepository } from '../ports/collection.repository';

export class FakeUnitOfWork extends UnitOfWork {
  run<Result>(work: () => Promise<Result>): Promise<Result> {
    return work();
  }
}

export class FakeBookDirectory extends BookDirectory {
  areAllKnown = true;

  async isKnown(): Promise<boolean> {
    return this.areAllKnown;
  }
}

interface Entry<Book> {
  userId: UserId;
  book: Book;
}

export class InMemoryCollectionRepository extends CollectionRepository {
  private readonly owned = new Map<string, Entry<OwnedBook>>();
  private readonly wanted = new Map<string, Entry<WantedBook>>();

  get size(): number {
    return this.owned.size + this.wanted.size;
  }

  async findByBook(userId: UserId, bookId: BookId): Promise<MatchingEntries> {
    return {
      ownedBooks: find(this.owned, userId, bookId),
      wantedBooks: find(this.wanted, userId, bookId),
    };
  }

  async addOwnedBook(userId: UserId, book: OwnedBook): Promise<void> {
    this.owned.set(book.id.toPrimitives(), { userId, book });
  }

  async addWantedBook(userId: UserId, book: WantedBook): Promise<void> {
    this.wanted.set(book.id.toPrimitives(), { userId, book });
  }

  async removeOwnedBook(userId: UserId, id: Uuid): Promise<void> {
    remove(this.owned, userId, id);
  }

  async removeWantedBook(userId: UserId, id: Uuid): Promise<void> {
    remove(this.wanted, userId, id);
  }
}

function find<Book extends OwnedBook | WantedBook>(
  entries: Map<string, Entry<Book>>,
  userId: UserId,
  bookId: BookId,
): Book[] {
  return [...entries.values()]
    .filter(entry => entry.userId.isEqualTo(userId))
    .map(({ book }) => book)
    .filter(({ reference }) => reference.toPrimitives().bookId === bookId.toPrimitives());
}

function remove<Book>(entries: Map<string, Entry<Book>>, userId: UserId, id: Uuid): void {
  if (entries.get(id.toPrimitives())?.userId.isEqualTo(userId)) {
    entries.delete(id.toPrimitives());
  }
}
