import type { BookId, UserId } from '@owned/shared-kernel';

export abstract class OwnedBooks {
  abstract has(userId: UserId, bookId: BookId): Promise<boolean>;
}
