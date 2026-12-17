import { Entity, type Uuid } from '@owned/domain-driven-design-domain';
import type { UserId } from '@owned/shared-kernel';

import type { BookReference } from '../value-objects/book-reference.value-object';
import { createEntryId } from './create-entry-id';

export class WantedBook extends Entity<Uuid> {
  constructor(
    id: Uuid,
    readonly reference: BookReference,
  ) {
    super(id);
  }

  static create(userId: UserId, reference: BookReference): WantedBook {
    return new WantedBook(createEntryId('wanted', userId, reference), reference);
  }

  get isSpecificEdition(): boolean {
    return this.reference.hasEdition;
  }

  isCompletedBy(book: BookReference): boolean {
    return (
      !this.reference.isIdentified && book.isIdentified && this.reference.isSameEditionAs(book)
    );
  }

  isSatisfiedBy(book: BookReference): boolean {
    return this.isSpecificEdition
      ? this.reference.isSameEditionAs(book)
      : this.reference.isSameBookAs(book);
  }
}
