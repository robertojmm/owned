import { type Clock, UseCase } from '@owned/domain-driven-design-application';

import { NoPendingReportsException } from '../exceptions/no-pending-reports.exception';
import type { AdminLog } from '../ports/admin-log';
import type { ModeratedReviews } from '../ports/moderated-reviews';
import type { Actor } from '../services/manageable-reader';

export interface DismissReportsInput extends Actor {
  reviewId: string;
}

export class DismissReportsUseCase extends UseCase<DismissReportsInput, void> {
  constructor(
    private readonly reviews: ModeratedReviews,
    private readonly log: AdminLog,
    private readonly clock: Clock,
  ) {
    super();
  }

  async execute({ adminId, adminName, reviewId }: DismissReportsInput): Promise<void> {
    const review = await this.reviews.findReported(reviewId);

    if (!review) {
      throw new NoPendingReportsException(reviewId);
    }

    await this.reviews.dismissReports(reviewId, this.clock.now());
    await this.log.record({
      adminId,
      adminName,
      action: 'dismiss-reports',
      targetName: review.username,
      detail: review.bookTitle,
    });
  }
}
