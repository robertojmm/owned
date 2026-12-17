import type { BookToCheck, CheckResult } from './types';

export interface Actions {
  canOwn: boolean;
  canWantAnyEdition: boolean;
  canWantThisEdition: boolean;
  entriesToDisown: string[];
  entriesToUnwant: string[];
}

export function getActions(
  { ownership, isWanted, ownedBooks, wantedBooks }: CheckResult,
  { bookId, isbn }: BookToCheck,
): Actions {
  return {
    canOwn: isbn ? ownership !== 'this-edition' : ownership === 'not-owned',
    canWantAnyEdition: bookId !== undefined && ownership === 'not-owned' && !isWanted,
    canWantThisEdition: isbn !== undefined && ownership !== 'this-edition' && !isWanted,
    entriesToDisown: ownedBooks.filter(book => book.isbn === isbn).map(({ id }) => id),
    entriesToUnwant: isWanted
      ? wantedBooks.filter(book => !book.isbn || book.isbn === isbn).map(({ id }) => id)
      : [],
  };
}
