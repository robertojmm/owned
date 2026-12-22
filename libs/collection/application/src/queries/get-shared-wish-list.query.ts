import { ShareToken } from '@owned/collection-domain';
import { Query } from '@owned/domain-driven-design-application';

import { SharedWishListNotFoundException } from '../exceptions/shared-wish-list-not-found.exception';
import type { ShelfReader } from '../ports/shelf-reader';
import type { WishListShares } from '../ports/wish-list-shares';
import { type SharedWishListView, toSharedWishList } from '../views/shared-wish-list';
import { toShelfBooks } from '../views/shelf-book';

export interface GetSharedWishListInput {
  token: string;
}

export class GetSharedWishListQuery extends Query<GetSharedWishListInput, SharedWishListView> {
  constructor(
    private readonly shares: WishListShares,
    private readonly shelves: ShelfReader,
  ) {
    super();
  }

  async execute({ token }: GetSharedWishListInput): Promise<SharedWishListView> {
    if (!ShareToken.isValid(token)) {
      throw new SharedWishListNotFoundException();
    }

    const owner = await this.shares.findOwner(ShareToken.fromString(token));

    if (!owner) {
      throw new SharedWishListNotFoundException();
    }

    const wishes = toShelfBooks(await this.shelves.findNewestFirst('wanted', owner.userId));

    return toSharedWishList(owner.name, wishes);
  }
}
