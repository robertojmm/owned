import { Query } from '@owned/domain-driven-design-application';
import { UserId } from '@owned/shared-kernel';

import type { WishListShares } from '../ports/wish-list-shares';
import type { WishListShareView } from '../views/wish-list-share';

export interface GetWishListShareInput {
  userId: string;
}

export class GetWishListShareQuery extends Query<GetWishListShareInput, WishListShareView> {
  constructor(private readonly shares: WishListShares) {
    super();
  }

  async execute({ userId }: GetWishListShareInput): Promise<WishListShareView> {
    const token = await this.shares.findToken(UserId.fromString(userId));

    return { token: token?.toPrimitives() };
  }
}
