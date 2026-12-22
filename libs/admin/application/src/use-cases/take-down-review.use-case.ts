import { UseCase } from '@owned/domain-driven-design-application';

import { ModeratedReviewNotFoundException } from '../exceptions/review-not-found.exception';
import type { AdminLog } from '../ports/admin-log';
import type { ModeratedReviews } from '../ports/moderated-reviews';
import { type Actor, cleanReason } from '../services/manageable-reader';

export interface TakeDownReviewInput extends Actor {
  userId: string;
  bookId: string;
  reason?: string | null;
}

export class TakeDownReviewUseCase extends UseCase<TakeDownReviewInput, void> {
  constructor(
    private readonly reviews: ModeratedReviews,
    private readonly log: AdminLog,
  ) {
    super();
  }

  async execute({
    adminId,
    adminName,
    userId,
    bookId,
    reason,
  }: TakeDownReviewInput): Promise<void> {
    const review = await this.reviews.find(userId, bookId);

    if (!review) {
      throw new ModeratedReviewNotFoundException(userId, bookId);
    }

    await this.reviews.remove(userId, bookId);
    const why = cleanReason(reason);
    await this.log.record({
      adminId,
      adminName,
      action: 'remove-review',
      targetName: review.username,
      detail: why ? `${review.bookTitle}: ${why}` : review.bookTitle,
    });
  }
}
