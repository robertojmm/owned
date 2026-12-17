import type { Nullish } from '@owned/custom-types';
import type { UserId } from '@owned/shared-kernel';

import type { BookLabel } from '../entities/book-label';
import { OwnedBook } from '../entities/owned-book.entity';
import { WantedBook } from '../entities/wanted-book.entity';
import type { BookReference } from '../value-objects/book-reference.value-object';
import type { MatchingEntries } from './book-checker';

export interface CollectionChange<Entry extends OwnedBook | WantedBook = OwnedBook | WantedBook> {
  entry: Entry;
  isNew: boolean;
  ownedBooksToRemove: readonly OwnedBook[];
  wantedBooksToRemove: readonly WantedBook[];
}

export const ALREADY_OWNED = 'already-owned';

export class CollectionChanges {
  static owning(
    userId: UserId,
    reference: BookReference,
    { ownedBooks, wantedBooks }: MatchingEntries,
    label?: Nullish<BookLabel>,
  ): CollectionChange<OwnedBook> | typeof ALREADY_OWNED {
    if (!reference.hasEdition && ownedBooks.some(owned => owned.reference.hasEdition)) {
      return ALREADY_OWNED;
    }

    const existing = ownedBooks.find(owned => owned.reference.isEqualTo(reference));

    return {
      entry: existing ?? OwnedBook.create(userId, reference, label),
      isNew: !existing,
      ownedBooksToRemove: ownedBooks.filter(owned => owned.isCompletedBy(reference)),
      wantedBooksToRemove: wantedBooks.filter(wanted => wanted.isSatisfiedBy(reference)),
    };
  }

  static wanting(
    userId: UserId,
    reference: BookReference,
    { ownedBooks, wantedBooks }: MatchingEntries,
    label?: Nullish<BookLabel>,
  ): CollectionChange<WantedBook> | typeof ALREADY_OWNED {
    const wanted = WantedBook.create(userId, reference, label);

    if (ownedBooks.some(owned => wanted.isSatisfiedBy(owned.reference))) {
      return ALREADY_OWNED;
    }

    const existing = wantedBooks.find(wish => wish.reference.isEqualTo(reference));

    return {
      entry: existing ?? wanted,
      isNew: !existing,
      ownedBooksToRemove: [],
      wantedBooksToRemove: wantedBooks.filter(wish => wish.isCompletedBy(reference)),
    };
  }
}
