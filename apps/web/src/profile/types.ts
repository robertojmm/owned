import type { AvatarStyle } from '@owned/reading-domain';

import type { Review } from '../reading/types';

export interface Avatar {
  style: AvatarStyle;
  seed: string;
}

export interface ReaderProfile {
  avatar: Avatar;
  isPublic: boolean;
}

export interface ProfileBook {
  bookId: string;
  title: string;
  authors: string[];
  coverUrl?: string;
  rating?: number;
  review?: Review;
}

export interface SharedRating {
  bookId: string;
  title: string;
  theirs: number;
  mine: number;
}

export interface Affinity {
  percent: number;
  commonCount: number;
  agreed: SharedRating[];
  disagreed: SharedRating[];
}

export interface PublicProfile {
  username: string;
  name: string;
  avatar: Avatar;
  memberSince: string;
  isPublic: boolean;
  isOwn: boolean;
  ownedCount: number;
  readCount: number;
  reading: ProfileBook[];
  read: ProfileBook[];
  affinity?: Affinity;
}
