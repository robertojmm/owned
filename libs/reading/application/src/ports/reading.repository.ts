import type { ReadingHistory } from '@owned/reading-domain';
import type { BookId, UserId } from '@owned/shared-kernel';

export abstract class ReadingRepository {
  abstract findForUpdate(userId: UserId, bookId: BookId): Promise<ReadingHistory>;
  abstract findOfOwnedBooks(userId: UserId): Promise<ReadingHistory[]>;
  abstract save(userId: UserId, history: ReadingHistory): Promise<void>;
}
