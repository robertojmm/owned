import {
  type BookReference,
  type MatchingEntries,
  type OwnedBook,
  type WantedBook,
} from '@owned/collection-domain';
import type { Nullish } from '@owned/custom-types';
import { UnitOfWork } from '@owned/domain-driven-design-application';
import type { Uuid } from '@owned/domain-driven-design-domain';
import { type BookId, Isbn, type UserId } from '@owned/shared-kernel';

import { BookDirectory } from '../ports/book-directory';
import { BookIdentifier } from '../ports/book-identifier';
import { CollectionRepository } from '../ports/collection.repository';
import { IdentificationQueue } from '../ports/identification-queue';
import { PendingBooksReader } from '../ports/pending-books-reader';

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

  async findByBook(userId: UserId, book: BookReference): Promise<MatchingEntries> {
    return {
      ownedBooks: find(this.owned, userId, owned => owned.isSameBookAs(book)),
      wantedBooks: find(this.wanted, userId, wanted => wanted.isSameBookAs(book)),
    };
  }

  async findPending(userId: UserId): Promise<MatchingEntries> {
    return {
      ownedBooks: find(this.owned, userId, owned => !owned.isIdentified),
      wantedBooks: find(this.wanted, userId, wanted => !wanted.isIdentified),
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
  matches: (reference: BookReference) => boolean,
): Book[] {
  return [...entries.values()]
    .filter(entry => entry.userId.isEqualTo(userId))
    .map(({ book }) => book)
    .filter(({ reference }) => matches(reference));
}

function remove<Book>(entries: Map<string, Entry<Book>>, userId: UserId, id: Uuid): void {
  if (entries.get(id.toPrimitives())?.userId.isEqualTo(userId)) {
    entries.delete(id.toPrimitives());
  }
}

export interface IdentificationRequest {
  isbns: string[];
  delayInSeconds: number;
  attempt?: number;
}

export class FakeIdentificationQueue extends IdentificationQueue {
  readonly requests: IdentificationRequest[] = [];

  async request(
    isbns: readonly Isbn[],
    options: { delayInSeconds: number; attempt?: number },
  ): Promise<void> {
    this.requests.push({ isbns: isbns.map(isbn => isbn.toPrimitives()), ...options });
  }
}

export class FakeBookIdentifier extends BookIdentifier {
  readonly asked: string[] = [];
  readonly books = new Map<string, BookId>();
  readonly failures = new Map<string, Error>();

  async findBookId(isbn: Isbn): Promise<Nullish<BookId>> {
    const value = isbn.toPrimitives();
    this.asked.push(value);
    const failure = this.failures.get(value);

    if (failure) {
      throw failure;
    }

    return this.books.get(value);
  }
}

export class InMemoryPendingBooksReader extends PendingBooksReader {
  constructor(
    private readonly collection: InMemoryCollectionRepository,
    private readonly readers: readonly UserId[],
  ) {
    super();
  }

  async findIsbns(): Promise<Isbn[]> {
    const isbns = new Set<string>();

    for (const reader of this.readers) {
      const { ownedBooks, wantedBooks } = await this.collection.findPending(reader);

      for (const { reference } of [...ownedBooks, ...wantedBooks]) {
        isbns.add(reference.toPrimitives().isbn ?? '');
      }
    }

    return [...isbns].map(isbn => Isbn.fromString(isbn));
  }

  async findReaders(isbn: Isbn): Promise<UserId[]> {
    const found: UserId[] = [];

    for (const reader of this.readers) {
      const { ownedBooks, wantedBooks } = await this.collection.findPending(reader);
      const entries = [...ownedBooks, ...wantedBooks];

      if (entries.some(({ reference }) => reference.toPrimitives().isbn === isbn.toPrimitives())) {
        found.push(reader);
      }
    }

    return found;
  }
}
