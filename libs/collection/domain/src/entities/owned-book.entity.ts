import type { Nullish } from '@owned/custom-types';
import { Entity, Uuid } from '@owned/domain-driven-design-domain';

import type { BookReference } from '../value-objects/book-reference.value-object';
import type { BookLabel } from './book-label';

export class OwnedBook extends Entity<Uuid> {
  constructor(
    id: Uuid,
    readonly reference: BookReference,
    readonly label?: Nullish<BookLabel>,
  ) {
    super(id);
  }

  static create(reference: BookReference, label?: Nullish<BookLabel>): OwnedBook {
    return new OwnedBook(Uuid.generate(), reference, label);
  }

  identifiedAs(book: BookReference): OwnedBook {
    return this.reference.isIdentifiedBy(book) ? new OwnedBook(this.id, book, this.label) : this;
  }

  isReplacedBy(book: BookReference): boolean {
    return !this.reference.hasEdition && book.hasEdition && this.reference.isSameBookAs(book);
  }
}
