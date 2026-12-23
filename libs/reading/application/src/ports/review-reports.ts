export const REPORT_REASONS = ['spoilers', 'offensive', 'spam', 'other'] as const;

export type ReportReason = (typeof REPORT_REASONS)[number];

export interface ReportableReview {
  authorId: string;
}

export interface ReviewReport {
  reviewId: string;
  reporterId: string;
  reason: ReportReason;
  detail: string | null;
}

export abstract class ReviewReports {
  abstract findReportable(reviewId: string): Promise<ReportableReview | undefined>;
  abstract save(report: ReviewReport): Promise<boolean>;
}
