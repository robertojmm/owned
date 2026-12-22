import { Generated } from 'kysely';

export interface WishListShareTable {
  wishListShare: WishListShareTuple;
}

export interface WishListShareTuple {
  userId: string;
  token: string;
  createdAt: Generated<Date>;
}
