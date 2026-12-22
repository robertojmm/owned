import {
  type BookReference,
  type CollectionChange,
  type MatchingEntries,
  OwnedBook,
  type ShareToken,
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
import { type ShelfEntry, type ShelfList, ShelfReader } from '../ports/shelf-reader';
import { type WishListOwner, WishListShares } from '../ports/wish-list-shares';

export class FakeUnitOfWork extends UnitOfWork {
  run<Result>(work: () => Promise<Result>): Promise<Result> {
    return work();
  }
}

export class FakeBookDirectory extends BookDirectory {
  areAllKnown = true;

  readonly editions = new Map<string, BookId>();

  async isKnown(): Promise<boolean> {
    return this.areAllKnown;
  }

  async findBookIds(isbns: readonly Isbn[]): Promise<Map<string, BookId>> {
    return new Map(
      isbns.flatMap(isbn => {
        const bookId = this.editions.get(isbn.toPrimitives());

        return bookId ? [[isbn.toPrimitives(), bookId] as const] : [];
      }),
    );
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

  async apply(
    userId: UserId,
    { entry, hasChanged, ownedBooksToRemove, wantedBooksToRemove }: CollectionChange,
  ): Promise<Uuid> {
    const id = entry.id.toPrimitives();

    if (hasChanged) {
      if (entry instanceof OwnedBook) {
        this.owned.set(id, { userId, book: entry });
      } else {
        this.wanted.set(id, { userId, book: entry });
      }
    }

    for (const { id } of ownedBooksToRemove) {
      remove(this.owned, userId, id);
    }
    for (const { id } of wantedBooksToRemove) {
      remove(this.wanted, userId, id);
    }

    return entry.id;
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

export class InMemoryWishListShares extends WishListShares {
  private readonly tokens = new Map<string, { owner: WishListOwner; token: ShareToken }>();

  constructor(private readonly names: ReadonlyMap<string, string> = new Map()) {
    super();
  }

  async findToken(userId: UserId): Promise<Nullish<ShareToken>> {
    return this.tokens.get(userId.toPrimitives())?.token;
  }

  async findOwner(token: ShareToken): Promise<Nullish<WishListOwner>> {
    return [...this.tokens.values()].find(share => share.token.isEqualTo(token))?.owner;
  }

  async save(userId: UserId, token: ShareToken): Promise<void> {
    const name = this.names.get(userId.toPrimitives()) ?? userId.toPrimitives();

    this.tokens.set(userId.toPrimitives(), { owner: { userId, name }, token });
  }

  async remove(userId: UserId): Promise<void> {
    this.tokens.delete(userId.toPrimitives());
  }
}

export class InMemoryShelfReader extends ShelfReader {
  readonly wanted = new Map<string, ShelfEntry[]>();

  async findNewestFirst(list: ShelfList, userId: UserId): Promise<ShelfEntry[]> {
    return list === 'wanted' ? (this.wanted.get(userId.toPrimitives()) ?? []) : [];
  }
}
