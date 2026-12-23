import { type Clock, Query } from '@owned/domain-driven-design-application';

import type { ActivityItem, ActivityReader } from '../ports/activity-reader';

export const RECENT_ACTIVITY_DAYS = 30;
export const RECENT_ACTIVITY_SHOWN = 5;

const DAY_IN_MS = 24 * 60 * 60 * 1000;
const LOOKED_AT = 40;

export class GetRecentActivityQuery extends Query<{ viewerId: string }, ActivityItem[]> {
  constructor(
    private readonly activity: ActivityReader,
    private readonly clock: Clock,
  ) {
    super();
  }

  async execute({ viewerId }: { viewerId: string }): Promise<ActivityItem[]> {
    const since = new Date(this.clock.now().getTime() - RECENT_ACTIVITY_DAYS * DAY_IN_MS);
    const items = await this.activity.find({ viewerId, scope: 'others', since, limit: LOOKED_AT });
    const seen = new Set<string>();

    return items
      .filter(({ reader }) => !seen.has(reader.username) && Boolean(seen.add(reader.username)))
      .slice(0, RECENT_ACTIVITY_SHOWN);
  }
}
