import { UseCase } from '@owned/domain-driven-design-application';
import type { Notifier } from '@owned/notifications-application';

import { OwnReviewReportException } from '../exceptions/own-review-report.exception';
import { ReviewNotFoundException } from '../exceptions/review-not-found.exception';
import type { ReportReason, ReviewReports } from '../ports/review-reports';

export const MAX_REPORT_DETAIL_LENGTH = 500;

export interface ReportReviewInput {
  reporterId: string;
  reviewId: string;
  reason: ReportReason;
  detail?: string | null;
}

export class ReportReviewUseCase extends UseCase<ReportReviewInput, void> {
  constructor(
    private readonly reports: ReviewReports,
    private readonly notifier: Notifier,
  ) {
    super();
  }

  async execute({ reporterId, reviewId, reason, detail }: ReportReviewInput): Promise<void> {
    const review = await this.reports.findReportable(reviewId);

    if (!review) {
      throw new ReviewNotFoundException(reviewId);
    }
    if (review.authorId === reporterId) {
      throw new OwnReviewReportException();
    }

    const isNew = await this.reports.save({
      reviewId,
      reporterId,
      reason,
      detail: detail?.trim().slice(0, MAX_REPORT_DETAIL_LENGTH) || null,
    });

    if (isNew) {
      await this.notifier.reviewReported();
    }
  }
}
