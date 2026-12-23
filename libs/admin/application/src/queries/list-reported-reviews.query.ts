import { Query } from '@owned/domain-driven-design-application';

import type { AdminReports } from '../ports/admin-reports';
import type { PageView, ReportedReviewView } from '../views/admin-views';

export const REPORTED_REVIEWS_PER_PAGE = 20;

export class ListReportedReviewsQuery extends Query<
  { page?: number },
  PageView<ReportedReviewView>
> {
  constructor(private readonly reports: AdminReports) {
    super();
  }

  async execute({ page = 1 }: { page?: number }): Promise<PageView<ReportedReviewView>> {
    const { rows, total } = await this.reports.reportedReviews({
      offset: (page - 1) * REPORTED_REVIEWS_PER_PAGE,
      limit: REPORTED_REVIEWS_PER_PAGE,
    });

    return {
      items: rows.map(({ writtenAt, reports, ...row }) => ({
        ...row,
        writtenAt: writtenAt.toISOString(),
        reports: reports.map(({ detail, reportedAt, ...report }) => ({
          ...report,
          detail: detail ?? undefined,
          reportedAt: reportedAt.toISOString(),
        })),
      })),
      total,
      page,
      pageSize: REPORTED_REVIEWS_PER_PAGE,
    };
  }
}
