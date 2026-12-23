import type { AvatarStyle } from '@owned/reading-domain';

import type { GoalProgress, Review } from '../reading/types';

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
  goal?: GoalProgress & { year: number };
}

export interface YearBook {
  bookId: string;
  title: string;
  authors: string[];
  coverUrl?: string;
}

export interface YearTimedBook extends YearBook {
  days: number;
}

export interface YearInReview {
  username: string;
  name: string;
  avatar: Avatar;
  isOwn: boolean;
  year: number;
  years: number[];
  readCount: number;
  previousYearCount?: number;
  addedCount: number;
  rereadCount: number;
  undatedCount?: number;
  months: number[];
  pages?: { total: number; bookCount: number };
  pendingPageCount: number;
  averageRating?: number;
  favorites: YearBook[];
  topAuthor?: { name: string; count: number };
  fastest?: YearTimedBook;
  longest?: YearTimedBook;
  books: (YearBook & { finishedOn?: string; rating?: number })[];
  goal?: GoalProgress;
}
