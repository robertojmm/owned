import { Generated } from 'kysely';

export interface FollowTable {
  follow: FollowTuple;
}

export interface FollowTuple {
  followerId: string;
  followedId: string;
  createdAt: Generated<Date>;
}
