import { ConflictException } from '@owned/domain-driven-design-application';
import type { BookId } from '@owned/shared-kernel';

export class BookNotOwnedException extends ConflictException {
  constructor(bookId: BookId) {
    super(`Not owned: '${bookId.toPrimitives()}'`);
  }
}
