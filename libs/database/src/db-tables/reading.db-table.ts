import { Generated } from 'kysely';

export interface ReadingTables {
  reading: ReadingTuple;
  rating: RatingTuple;
  review: ReviewTuple;
  reviewReport: ReviewReportTuple;
}

export interface ReadingTuple {
  id: string;
  userId: string;
  bookId: string;
  isFinished: boolean;
  startedOn: string | null;
  finishedOn: string | null;
  createdAt: Generated<Date>;
}

export interface RatingTuple {
  userId: string;
  bookId: string;
  stars: number;
  createdAt: Generated<Date>;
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
