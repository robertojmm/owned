import { Query } from '@owned/domain-driven-design-application';

import type { AdminReports } from '../ports/admin-reports';

export class CountPendingReportsQuery extends Query<void, { count: number }> {
  constructor(private readonly reports: AdminReports) {
    super();
  }

  async execute(): Promise<{ count: number }> {
    return { count: await this.reports.pendingReportCount() };
  }
}
