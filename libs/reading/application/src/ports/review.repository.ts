import type { Nullish } from '@owned/custom-types';
import type { Review } from '@owned/reading-domain';
import type { BookId, UserId } from '@owned/shared-kernel';

export abstract class ReviewRepository {
  abstract find(userId: UserId, bookId: BookId): Promise<Nullish<Review>>;
  abstract save(userId: UserId, bookId: BookId, review: Review): Promise<void>;
  abstract remove(userId: UserId, bookId: BookId): Promise<void>;
}
