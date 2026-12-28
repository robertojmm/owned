import type { Nullish } from '@owned/custom-types';

import type { BookLabel } from '../entities/book-label';
import { OwnedBook } from '../entities/owned-book.entity';
import { WantedBook } from '../entities/wanted-book.entity';
import type { BookReference } from '../value-objects/book-reference.value-object';
import type { Formats } from '../value-objects/formats.value-object';
import type { MatchingEntries } from './book-checker';

export interface CollectionChange<Entry extends OwnedBook | WantedBook = OwnedBook | WantedBook> {
  entry: Entry;
  hasChanged: boolean;
  ownedBooksToRemove: readonly OwnedBook[];
  wantedBooksToRemove: readonly WantedBook[];
}

export const ALREADY_OWNED = 'already-owned';

export class CollectionChanges {
  static owning(
    reference: BookReference,
    { ownedBooks, wantedBooks }: MatchingEntries,
    label?: Nullish<BookLabel>,
    formats?: Nullish<Formats>,
  ): CollectionChange<OwnedBook> | typeof ALREADY_OWNED {
    if (!reference.hasEdition && ownedBooks.some(owned => owned.reference.hasEdition)) {
      return ALREADY_OWNED;
    }

    const existing = ownedBooks.find(owned => owned.reference.key === reference.key);
    const entry =
      existing?.identifiedAs(reference).keptIn(formats) ??
      OwnedBook.create(reference, label, formats);

    return {
      entry,
      hasChanged: entry !== existing,
      ownedBooksToRemove: ownedBooks.filter(owned => owned.isReplacedBy(reference)),
      wantedBooksToRemove: wantedBooks.filter(wanted => wanted.isSatisfiedBy(reference)),
    };
  }

  static wanting(
    reference: BookReference,
    { ownedBooks, wantedBooks }: MatchingEntries,
    label?: Nullish<BookLabel>,
  ): CollectionChange<WantedBook> | typeof ALREADY_OWNED {
    const wanted = WantedBook.create(reference, label);

    if (ownedBooks.some(owned => wanted.isSatisfiedBy(owned.reference))) {
      return ALREADY_OWNED;
    }

    const existing = wantedBooks.find(wish => wish.reference.key === reference.key);
    const entry = existing?.identifiedAs(reference) ?? wanted;

    return {
      entry,
      hasChanged: entry !== existing,
      ownedBooksToRemove: [],
      wantedBooksToRemove: [],
    };
  }
}
