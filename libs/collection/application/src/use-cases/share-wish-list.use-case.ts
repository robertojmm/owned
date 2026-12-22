import { SHARE_TOKEN_LENGTH, ShareToken } from '@owned/collection-domain';
import { UseCase } from '@owned/domain-driven-design-application';
import { UserId } from '@owned/shared-kernel';

import type { WishListShares } from '../ports/wish-list-shares';
import type { WishListShareView } from '../views/wish-list-share';

export interface ShareWishListInput {
  userId: string;
}

export class ShareWishListUseCase extends UseCase<ShareWishListInput, WishListShareView> {
  constructor(
    private readonly shares: WishListShares,
    private readonly randomBytes: (size: number) => Uint8Array,
  ) {
    super();
  }

  async execute({ userId }: ShareWishListInput): Promise<WishListShareView> {
    const token = ShareToken.fromRandomBytes(this.randomBytes(SHARE_TOKEN_LENGTH));

    await this.shares.save(UserId.fromString(userId), token);

    return { token: token.toPrimitives() };
  }
}
