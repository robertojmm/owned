import { Query } from '@owned/domain-driven-design-application';

import type { AdminReports } from '../ports/admin-reports';
import type { PageView, ReviewView } from '../views/admin-views';

export const REVIEWS_PER_PAGE = 20;

export class ListReviewsQuery extends Query<{ page?: number }, PageView<ReviewView>> {
  constructor(private readonly reports: AdminReports) {
    super();
  }

  async execute({ page = 1 }: { page?: number }): Promise<PageView<ReviewView>> {
    const { rows, total } = await this.reports.reviews({
      offset: (page - 1) * REVIEWS_PER_PAGE,
      limit: REVIEWS_PER_PAGE,
    });

    return {
      items: rows.map(({ writtenAt, ...row }) => ({ ...row, writtenAt: writtenAt.toISOString() })),
      total,
      page,
      pageSize: REVIEWS_PER_PAGE,
    };
  }
}
