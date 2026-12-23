import { Query } from '@owned/domain-driven-design-application';

import type { Follows } from '../ports/follows';
import type { FollowsView } from '../views/social-views';

export class ListFollowsQuery extends Query<{ userId: string }, FollowsView> {
  constructor(private readonly follows: Follows) {
    super();
  }

  async execute({ userId }: { userId: string }): Promise<FollowsView> {
    const [following, followers] = await Promise.all([
      this.follows.listFollowing(userId),
      this.follows.listFollowers(userId),
    ]);

    return { following, followers };
  }
}
