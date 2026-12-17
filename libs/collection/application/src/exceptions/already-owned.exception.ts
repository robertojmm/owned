import type { BookReference } from '@owned/collection-domain';
import { ConflictException } from '@owned/domain-driven-design-application';

export class AlreadyOwnedException extends ConflictException {
  constructor(reference: BookReference) {
    const { bookId, isbn } = reference.toPrimitives();

    super(`Already owned: '${isbn ?? bookId}'`);
  }
}
