import type { Nullish } from '@owned/custom-types';
import type { BookId, Isbn, UserId } from '@owned/shared-kernel';

export abstract class BookUsage {
  abstract isUsedByOthers(bookId: BookId, userId: UserId): Promise<boolean>;
  abstract setEdition(bookId: BookId, isbn: Nullish<Isbn>): Promise<void>;
  abstract remove(bookId: BookId): Promise<void>;
}
