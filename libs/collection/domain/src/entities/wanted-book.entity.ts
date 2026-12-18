import type { Nullish } from '@owned/custom-types';
import { Entity, Uuid } from '@owned/domain-driven-design-domain';

import type { BookReference } from '../value-objects/book-reference.value-object';
import type { BookLabel } from './book-label';

export class WantedBook extends Entity<Uuid> {
  constructor(
    id: Uuid,
    readonly reference: BookReference,
    readonly label?: Nullish<BookLabel>,
  ) {
    super(id);
  }

  static create(reference: BookReference, label?: Nullish<BookLabel>): WantedBook {
    return new WantedBook(Uuid.generate(), reference, label);
  }

  get isSpecificEdition(): boolean {
    return this.reference.hasEdition;
  }

  identifiedAs(book: BookReference): WantedBook {
    return this.reference.isIdentifiedBy(book) ? new WantedBook(this.id, book, this.label) : this;
  }

  isSatisfiedBy(book: BookReference): boolean {
    return this.isSpecificEdition
      ? this.reference.isSameEditionAs(book)
      : this.reference.isSameBookAs(book);
  }
}
