import type { Nullish } from '@owned/custom-types';
import { Entity, type Uuid } from '@owned/domain-driven-design-domain';
import type { UserId } from '@owned/shared-kernel';

import type { BookReference } from '../value-objects/book-reference.value-object';
import type { BookLabel } from './book-label';
import { createEntryId } from './create-entry-id';

export class OwnedBook extends Entity<Uuid> {
  constructor(
    id: Uuid,
    readonly reference: BookReference,
    readonly label?: Nullish<BookLabel>,
  ) {
    super(id);
  }

  isCompletedBy(book: BookReference): boolean {
    const addsBook = !this.reference.isIdentified && book.isIdentified;
    const addsEdition = !this.reference.hasEdition && book.hasEdition;

    return (addsBook || addsEdition) && this.reference.isSameBookAs(book);
  }

  static create(userId: UserId, reference: BookReference, label?: Nullish<BookLabel>): OwnedBook {
    return new OwnedBook(createEntryId('owned', userId, reference), reference, label);
  }
}
