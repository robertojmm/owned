import { Generated } from 'kysely';

export interface ReadingTables {
  reading: ReadingTuple;
  rating: RatingTuple;
  review: ReviewTuple;
  reviewReport: ReviewReportTuple;
  reviewVote: ReviewVoteTuple;
  readingGoal: ReadingGoalTuple;
}

export interface ReadingTuple {
  id: string;
  userId: string;
  bookId: string;
  isFinished: boolean;
  startedOn: string | null;
  finishedOn: string | null;
  page: number | null;
  pages: number | null;
  createdAt: Generated<Date>;
  updatedAt: Generated<Date>;
}

export interface RatingTuple {
  userId: string;
  bookId: string;
  stars: number;
  createdAt: Generated<Date>;
  updatedAt: Generated<Date>;
}

export interface ReviewTuple {
  id: Generated<string>;
  userId: string;
  bookId: string;
  text: string;
  hasSpoilers: boolean;
  createdAt: Generated<Date>;
  updatedAt: Generated<Date>;
}

export interface ReviewReportTuple {
  id: string;
  reviewId: string;
  reporterId: string;
  reason: string;
  detail: string | null;
  createdAt: Generated<Date>;
  dismissedAt: Date | null;
}

export interface ReviewVoteTuple {
  reviewId: string;
  voterId: string;
  createdAt: Generated<Date>;
}

export interface ReadingGoalTuple {
  userId: string;
  year: number;
  target: number;
  updatedAt: Generated<Date>;
}
