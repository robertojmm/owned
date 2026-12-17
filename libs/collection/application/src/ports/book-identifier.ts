import type { Nullish } from '@owned/custom-types';
import type { BookId, Isbn, UserId } from '@owned/shared-kernel';

export abstract class BookIdentifier {
  abstract findBookId(isbn: Isbn, userId: UserId): Promise<Nullish<BookId>>;
}
