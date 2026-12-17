import { Entity, type Uuid } from '@owned/domain-driven-design-domain';

import type { BookReference } from '../value-objects/book-reference.value-object';

export class OwnedBook extends Entity<Uuid> {
  constructor(
    id: Uuid,
    readonly reference: BookReference,
  ) {
    super(id);
  }
}
