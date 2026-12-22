import type { AvatarPrimitives } from '@owned/reading-domain';

import type { ProfileBook } from '../ports/public-profile-reader';

export interface PublicProfileView {
  username: string;
  name: string;
  avatar: AvatarPrimitives;
  memberSince: Date;
  isPublic: boolean;
  isOwn: boolean;
  ownedCount: number;
  readCount: number;
  reading: ProfileBook[];
  read: ProfileBook[];
}
