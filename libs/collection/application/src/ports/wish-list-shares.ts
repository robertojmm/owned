import type { ShareToken } from '@owned/collection-domain';
import type { Nullish } from '@owned/custom-types';
import type { UserId } from '@owned/shared-kernel';

export interface WishListOwner {
  userId: UserId;
  name: string;
}

export abstract class WishListShares {
  abstract findToken(userId: UserId): Promise<Nullish<ShareToken>>;
  abstract findOwner(token: ShareToken): Promise<Nullish<WishListOwner>>;
  abstract save(userId: UserId, token: ShareToken): Promise<void>;
  abstract remove(userId: UserId): Promise<void>;
}
