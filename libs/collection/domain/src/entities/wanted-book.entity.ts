import { Entity, type Uuid } from '@owned/domain-driven-design-domain';

import type { BookReference } from '../value-objects/book-reference.value-object';

export class WantedBook extends Entity<Uuid> {
  constructor(
    id: Uuid,
    readonly reference: BookReference,
  ) {
    super(id);
  }

  get isSpecificEdition(): boolean {
    return this.reference.hasEdition;
  }

  isSatisfiedBy(book: BookReference): boolean {
    return this.isSpecificEdition
      ? this.reference.isSameEditionAs(book)
      : this.reference.isSameBookAs(book);
  }
}
