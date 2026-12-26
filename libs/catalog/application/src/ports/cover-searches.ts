import type { BookId } from '@owned/shared-kernel';

export abstract class CoverSearches {
  abstract request(bookId: BookId): Promise<void>;
}
