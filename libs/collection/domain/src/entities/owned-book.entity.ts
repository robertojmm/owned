import { Entity, type Uuid } from '@owned/domain-driven-design-domain';
import type { UserId } from '@owned/shared-kernel';

import type { BookReference } from '../value-objects/book-reference.value-object';
import { createEntryId } from './create-entry-id';

export class OwnedBook extends Entity<Uuid> {
  constructor(
    id: Uuid,
    readonly reference: BookReference,
  ) {
    super(id);
  }

  static create(userId: UserId, reference: BookReference): OwnedBook {
    return new OwnedBook(createEntryId('owned', userId, reference), reference);
  }
}
