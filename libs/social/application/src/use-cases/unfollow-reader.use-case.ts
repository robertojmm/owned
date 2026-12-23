import { UseCase } from '@owned/domain-driven-design-application';
import type { Notifier } from '@owned/notifications-application';

import { ReaderNotFoundException } from '../exceptions/reader-not-found.exception';
import type { Follows } from '../ports/follows';

export interface UnfollowReaderInput {
  followerId: string;
  username: string;
}

export class UnfollowReaderUseCase extends UseCase<UnfollowReaderInput, void> {
  constructor(
    private readonly follows: Follows,
    private readonly notifier: Notifier,
  ) {
    super();
  }

  async execute({ followerId, username }: UnfollowReaderInput): Promise<void> {
    const reader = await this.follows.findReader(username);

    if (!reader) {
      throw new ReaderNotFoundException(username);
    }

    await this.follows.unfollow(followerId, reader.userId);
    await this.notifier.unfollowed(followerId, reader.userId);
  }
}
