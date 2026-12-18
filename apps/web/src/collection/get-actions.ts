import type { BookToCheck, CheckResult, Entry } from './types';

export interface Actions {
  canOwn: boolean;
  canWantAnyEdition: boolean;
  canWantThisEdition: boolean;
  entriesToDisown: BookToCheck[];
  entriesToUnwant: BookToCheck[];
}

export function getActions(
  { ownership, isWanted, ownedBooks, wantedBooks }: CheckResult,
  { bookId, isbn }: BookToCheck,
): Actions {
  const toReference = (entry: Entry) => ({ bookId: entry.bookId ?? bookId, isbn: entry.isbn });

  return {
    canOwn: isbn ? ownership !== 'this-edition' : ownership === 'not-owned',
    canWantAnyEdition: bookId !== undefined && ownership === 'not-owned' && !isWanted,
    canWantThisEdition: isbn !== undefined && ownership !== 'this-edition' && !isWanted,
    entriesToDisown: ownedBooks.filter(book => book.isbn === isbn).map(toReference),
    entriesToUnwant: isWanted
      ? wantedBooks.filter(book => !book.isbn || book.isbn === isbn).map(toReference)
      : [],
  };
}
