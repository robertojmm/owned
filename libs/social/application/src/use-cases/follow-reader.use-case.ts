import { UseCase } from '@owned/domain-driven-design-application';
import type { Notifier } from '@owned/notifications-application';

import { ReaderNotFoundException } from '../exceptions/reader-not-found.exception';
import { SelfFollowException } from '../exceptions/self-follow.exception';
import { TooManyFollowsException } from '../exceptions/too-many-follows.exception';
import type { Follows } from '../ports/follows';

export const MAX_FOLLOWED_READERS = 1000;

export interface FollowReaderInput {
  followerId: string;
  username: string;
}

export class FollowReaderUseCase extends UseCase<FollowReaderInput, void> {
  constructor(
    private readonly follows: Follows,
    private readonly notifier: Notifier,
  ) {
    super();
  }

  async execute({ followerId, username }: FollowReaderInput): Promise<void> {
    const reader = await this.follows.findReader(username);

    if (!reader?.isPublic) {
      throw new ReaderNotFoundException(username);
    }
    if (reader.userId === followerId) {
      throw new SelfFollowException();
    }
    if (await this.follows.isFollowing(followerId, reader.userId)) {
      return;
    }
    if ((await this.follows.countFollowing(followerId)) >= MAX_FOLLOWED_READERS) {
      throw new TooManyFollowsException(MAX_FOLLOWED_READERS);
    }

    await this.follows.follow(followerId, reader.userId);
    await this.notifier.followed(followerId, reader.userId);
  }
}
