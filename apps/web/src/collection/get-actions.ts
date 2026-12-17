import type { CheckResult } from './types';

export interface Actions {
  canOwn: boolean;
  canWantAnyEdition: boolean;
  canWantThisEdition: boolean;
  entriesToDisown: string[];
  entriesToUnwant: string[];
}

export function getActions(
  { ownership, isWanted, ownedBooks, wantedBooks }: CheckResult,
  isbn?: string,
): Actions {
  return {
    canOwn: isbn ? ownership !== 'this-edition' : ownership === 'not-owned',
    canWantAnyEdition: ownership === 'not-owned' && !isWanted,
    canWantThisEdition: isbn !== undefined && ownership !== 'this-edition' && !isWanted,
    entriesToDisown: ownedBooks.filter(book => book.isbn === isbn).map(({ id }) => id),
    entriesToUnwant: isWanted
      ? wantedBooks.filter(book => !book.isbn || book.isbn === isbn).map(({ id }) => id)
      : [],
  };
}
