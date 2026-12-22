import { UseCase } from '@owned/domain-driven-design-application';
import { UserId } from '@owned/shared-kernel';

import type { WishListShares } from '../ports/wish-list-shares';

export interface StopSharingWishListInput {
  userId: string;
}

export class StopSharingWishListUseCase extends UseCase<StopSharingWishListInput> {
  constructor(private readonly shares: WishListShares) {
    super();
  }

  execute({ userId }: StopSharingWishListInput): Promise<void> {
    return this.shares.remove(UserId.fromString(userId));
  }
}
