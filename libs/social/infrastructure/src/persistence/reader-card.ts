import { Avatar } from '@owned/reading-domain';
import { UserId } from '@owned/shared-kernel';
import type { ReaderCard } from '@owned/social-application';

export interface ReaderCardRow {
  username?: string | null;
  displayUsername?: string | null;
  avatarStyle: string | null;
  avatarSeed: string | null;
  userId: string;
}

export function toReaderCard({
  username,
  displayUsername,
  avatarStyle,
  avatarSeed,
  userId,
}: ReaderCardRow): ReaderCard {
  return {
    username: username ?? '',
    name: displayUsername || username || '',
    avatar: (avatarStyle && avatarSeed
      ? Avatar.create(avatarStyle, avatarSeed)
      : Avatar.byDefault(UserId.fromString(userId))
    ).toPrimitives(),
  };
}
