import { ConflictException } from '@owned/domain-driven-design-application';
import type { Isbn } from '@owned/shared-kernel';

export class EditionAlreadyKnownException extends ConflictException {
  constructor(isbn: Isbn) {
    super(`Edition already known: '${isbn.toPrimitives()}'`);
  }
}
