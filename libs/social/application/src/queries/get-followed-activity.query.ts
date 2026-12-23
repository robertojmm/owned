import { type Clock, Query } from '@owned/domain-driven-design-application';

import type { ActivityReader } from '../ports/activity-reader';
import type { ActivityPageView } from '../views/social-views';

export const FOLLOWED_ACTIVITY_DAYS = 90;
export const ACTIVITY_PER_PAGE = 20;

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export interface GetFollowedActivityInput {
  viewerId: string;
  before?: Date;
}

export class GetFollowedActivityQuery extends Query<GetFollowedActivityInput, ActivityPageView> {
  constructor(
    private readonly activity: ActivityReader,
    private readonly clock: Clock,
  ) {
    super();
  }

  async execute({ viewerId, before }: GetFollowedActivityInput): Promise<ActivityPageView> {
    const since = new Date(this.clock.now().getTime() - FOLLOWED_ACTIVITY_DAYS * DAY_IN_MS);
    const items = await this.activity.find({
      viewerId,
      scope: 'followed',
      since,
      ...(before && { before }),
      limit: ACTIVITY_PER_PAGE + 1,
    });
    const page = items.slice(0, ACTIVITY_PER_PAGE);

    return {
      items: page,
      ...(items.length > ACTIVITY_PER_PAGE && { nextBefore: page[page.length - 1].at }),
    };
  }
}
