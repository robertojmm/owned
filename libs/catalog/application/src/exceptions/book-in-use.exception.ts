import { ConflictException } from '@owned/domain-driven-design-application';
import type { BookId } from '@owned/shared-kernel';

export class BookInUseException extends ConflictException {
  constructor(bookId: BookId) {
    super(`Book in use by other readers: '${bookId.toPrimitives()}'`);
  }
}
