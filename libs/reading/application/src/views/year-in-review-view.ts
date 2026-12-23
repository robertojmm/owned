import type { AvatarPrimitives } from '@owned/reading-domain';

import type { GoalProgressView } from './reading-goal-view';

export interface YearBookView {
  bookId: string;
  title: string;
  authors: readonly string[];
  coverUrl?: string;
}

export interface YearFinishedBookView extends YearBookView {
  finishedOn?: string;
  rating?: number;
}

export interface YearTimedBookView extends YearBookView {
  days: number;
}

export interface YearInReviewView {
  username: string;
  name: string;
  avatar: AvatarPrimitives;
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
  favorites: YearBookView[];
  topAuthor?: { name: string; count: number };
  fastest?: YearTimedBookView;
  longest?: YearTimedBookView;
  books: YearFinishedBookView[];
  goal?: GoalProgressView;
}
