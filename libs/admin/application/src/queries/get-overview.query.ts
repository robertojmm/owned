import { type Clock, Query } from '@owned/domain-driven-design-application';

import type { AdminLog } from '../ports/admin-log';
import type { AdminReports } from '../ports/admin-reports';
import { fillWeeks, firstWeekStart } from '../services/weeks';
import type { OverviewView } from '../views/admin-views';

export const SHOWN_WEEKS = 12;
export const SHOWN_ACTIONS = 20;

export class GetOverviewQuery extends Query<void, OverviewView> {
  constructor(
    private readonly reports: AdminReports,
    private readonly log: AdminLog,
    private readonly clock: Clock,
  ) {
    super();
  }

  async execute(): Promise<OverviewView> {
    const now = this.clock.now();
    const [figures, signUps, actions] = await Promise.all([
      this.reports.figures(now),
      this.reports.signUpsByWeek(firstWeekStart(now, SHOWN_WEEKS)),
      this.log.latest(SHOWN_ACTIONS),
    ]);

    return {
      ...figures,
      signUps: fillWeeks(signUps, now, SHOWN_WEEKS),
      latestActions: actions.map(({ id, adminName, action, targetName, detail, createdAt }) => ({
        id,
        adminName,
        action,
        targetName,
        detail: detail ?? undefined,
        createdAt: createdAt.toISOString(),
      })),
    };
  }
}
