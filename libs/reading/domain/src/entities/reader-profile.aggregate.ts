import { AggregateRoot } from '@owned/domain-driven-design-domain';
import type { UserId } from '@owned/shared-kernel';

import { Avatar } from '../value-objects/avatar.value-object';

export class ReaderProfile extends AggregateRoot<UserId> {
  constructor(
    readonly userId: UserId,
    readonly avatar: Avatar,
    readonly isPublic: boolean,
  ) {
    super(userId);
  }

  static byDefault(userId: UserId): ReaderProfile {
    return new ReaderProfile(userId, Avatar.byDefault(userId), false);
  }

  withAvatar(avatar: Avatar): ReaderProfile {
    return new ReaderProfile(this.userId, avatar, this.isPublic);
  }

  shown(): ReaderProfile {
    return new ReaderProfile(this.userId, this.avatar, true);
  }

  hidden(): ReaderProfile {
    return new ReaderProfile(this.userId, this.avatar, false);
  }
}
