import { Query } from '@owned/domain-driven-design-application';

import { ReaderNotFoundException } from '../exceptions/reader-not-found.exception';
import type { Follows } from '../ports/follows';
import type { FollowStatusView } from '../views/social-views';

export interface GetFollowStatusInput {
  viewerId: string;
  username: string;
}

export class GetFollowStatusQuery extends Query<GetFollowStatusInput, FollowStatusView> {
  constructor(private readonly follows: Follows) {
    super();
  }

  async execute({ viewerId, username }: GetFollowStatusInput): Promise<FollowStatusView> {
    const reader = await this.follows.findReader(username);
    const isOwn = reader?.userId === viewerId;

    if (!reader || (!reader.isPublic && !isOwn)) {
      throw new ReaderNotFoundException(username);
    }

    const [followerCount, followingCount, isFollowing] = await Promise.all([
      this.follows.countFollowers(reader.userId),
      this.follows.countFollowing(reader.userId),
      isOwn ? false : this.follows.isFollowing(viewerId, reader.userId),
    ]);

    return { followerCount, followingCount, isFollowing, isOwn };
  }
}
