import { BookChecker, BookReference, OwnedBook, WantedBook } from '@owned/collection-domain';
import { Uuid } from '@owned/domain-driven-design-domain';
import { BookId, Isbn } from '@owned/shared-kernel';

import type { BookToCheck, CheckResult, PendingBook, ShelfBook } from './types';

export interface Shelves {
  owned: readonly ShelfBook[];
  wanted: readonly ShelfBook[];
}

export function checkShelves(shelves: Shelves, { bookId, isbn }: BookToCheck): CheckResult {
  const book = { bookId: bookId ?? findOnShelves(shelves, { isbn })?.bookId, isbn };
  const owned = findEntries(shelves.owned, book);
  const wanted = findEntries(shelves.wanted, book);

  return {
    ...BookChecker.check(toReference(book), {
      ownedBooks: owned.map(
        ({ id, ...entry }) => new OwnedBook(Uuid.fromString(id), toReference(entry)),
      ),
      wantedBooks: wanted.map(
        ({ id, ...entry }) => new WantedBook(Uuid.fromString(id), toReference(entry)),
      ),
    }),
    ownedBooks: owned.map(({ id, isbn }) => ({ id, isbn })),
    wantedBooks: wanted.map(({ id, isbn }) => ({ id, isbn })),
  };
}

export function findOnShelves(
  { owned, wanted }: Shelves,
  { bookId, isbn }: BookToCheck,
): ShelfBook | undefined {
  const isIt = (book: ShelfBook) =>
    (bookId !== undefined && book.bookId === bookId) ||
    (isbn !== undefined && book.entries.some(entry => entry.isbn === isbn));

  return owned.find(isIt) ?? wanted.find(isIt);
}

export function findPending({ owned, wanted }: Shelves): PendingBook[] {
  const pendingOf = (books: readonly ShelfBook[], list: PendingBook['list']) =>
    books
      .filter(({ bookId }) => !bookId)
      .flatMap(({ entries }) => entries)
      .flatMap(({ id, isbn }) => (isbn ? [{ id, isbn, list }] : []));

  return [...pendingOf(owned, 'own'), ...pendingOf(wanted, 'want')];
}

function findEntries(books: readonly ShelfBook[], { bookId, isbn }: BookToCheck) {
  return books.flatMap(book =>
    book.entries
      .filter(
        entry =>
          (bookId !== undefined && book.bookId === bookId) ||
          (isbn !== undefined && entry.isbn === isbn),
      )
      .map(entry => ({ id: entry.id, bookId: book.bookId, isbn: entry.isbn })),
  );
}

function toReference({ bookId, isbn }: BookToCheck): BookReference {
  return new BookReference({
    bookId: bookId === undefined ? undefined : BookId.fromString(bookId),
    isbn: isbn === undefined ? undefined : Isbn.fromString(isbn),
  });
}
