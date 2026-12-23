import type { Nullish } from '@owned/custom-types';
import type { AvatarPrimitives } from '@owned/reading-domain';

export interface ReaderCard {
  username: string;
  name: string;
  avatar: AvatarPrimitives;
}

export interface KnownReader extends ReaderCard {
  userId: string;
  isPublic: boolean;
}

export interface FollowList {
  shown: ReaderCard[];
  hiddenCount: number;
}

export abstract class Follows {
  abstract findReader(username: string): Promise<Nullish<KnownReader>>;
  abstract follow(followerId: string, followedId: string): Promise<void>;
  abstract unfollow(followerId: string, followedId: string): Promise<void>;
  abstract isFollowing(followerId: string, followedId: string): Promise<boolean>;
  abstract countFollowing(userId: string): Promise<number>;
  abstract countFollowers(userId: string): Promise<number>;
  abstract listFollowing(userId: string): Promise<FollowList>;
  abstract listFollowers(userId: string): Promise<FollowList>;
}
