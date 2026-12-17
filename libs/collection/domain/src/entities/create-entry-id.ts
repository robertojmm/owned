import { Uuid } from '@owned/domain-driven-design-domain';
import type { UserId } from '@owned/shared-kernel';

import type { BookReference } from '../value-objects/book-reference.value-object';

export function createEntryId(
  list: 'owned' | 'wanted',
  userId: UserId,
  reference: BookReference,
): Uuid {
  const { bookId = '', isbn = '' } = reference.toPrimitives();

  return Uuid.derive(userId, `${list}:${bookId}:${isbn}`);
}
