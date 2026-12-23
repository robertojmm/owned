import type { Nullish } from '@owned/custom-types';
import type { AvatarPrimitives } from '@owned/reading-domain';

import type { ProfileBook, RatedBook } from '../ports/public-profile-reader';
import type { GoalProgressView } from './reading-goal-view';

export interface SharedRatingView extends RatedBook {
  theirs: number;
  mine: number;
}

export interface AffinityView {
  percent: number;
  commonCount: number;
  agreed: SharedRatingView[];
  disagreed: SharedRatingView[];
}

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
  affinity: Nullish<AffinityView>;
  goal?: GoalProgressView & { year: number };
}
