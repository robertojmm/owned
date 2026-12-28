import type { OwnedBook } from '../entities/owned-book.entity';
import type { WantedBook } from '../entities/wanted-book.entity';
import type { BookReference } from '../value-objects/book-reference.value-object';
import { type Format, Formats } from '../value-objects/formats.value-object';

export type Ownership = 'this-edition' | 'unknown-edition' | 'another-edition' | 'not-owned';

export interface CheckResult {
  ownership: Ownership;
  isWanted: boolean;
  formats: Format[];
}

export interface MatchingEntries {
  ownedBooks: readonly OwnedBook[];
  wantedBooks: readonly WantedBook[];
}

export class BookChecker {
  static check(scanned: BookReference, { ownedBooks, wantedBooks }: MatchingEntries): CheckResult {
    const owned = ownedBooks.map(({ reference }) => reference);

    return {
      ownership: ownershipOf(scanned, owned),
      isWanted: wantedBooks.some(
        wanted => wanted.isSatisfiedBy(scanned) && !owned.some(book => wanted.isSatisfiedBy(book)),
      ),
      formats: Formats.of(
        ownedBooks
          .filter(({ reference }) => reference.isSameBookAs(scanned))
          .map(book => book.formats),
      ),
    };
  }
}

function ownershipOf(scanned: BookReference, owned: readonly BookReference[]): Ownership {
  const editions = owned.filter(book => book.isSameBookAs(scanned));

  if (editions.length === 0) {
    return 'not-owned';
  }
  if (editions.some(edition => edition.isSameEditionAs(scanned))) {
    return 'this-edition';
  }

  return editions.every(edition => edition.hasEdition) ? 'another-edition' : 'unknown-edition';
}
