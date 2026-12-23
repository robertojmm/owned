import type { ReadingPrimitives, ReadingStatus } from '@owned/reading-domain';
import type { ReadingChange } from '@owned/sync-protocol';

import type { BookDetails } from '../collection/types';
import type { Avatar } from '../profile/types';

export interface BookReadings {
  bookId: string;
  status: ReadingStatus;
  rating?: number;
  readings: ReadingPrimitives[];
}

export interface ReadingStats {
  averageRating?: number;
  ratingCount: number;
  ratings: number[];
  readingCount: number;
  readCount: number;
}

export type NewReadingChange = ReadingChange & { book?: BookDetails };

export interface Review {
  text: string;
  hasSpoilers: boolean;
}

export interface ReaderSummary {
  username: string;
  name: string;
  avatar: Avatar;
}

export interface BookReader extends ReaderSummary {
  rating?: number;
}

export interface BookReaders {
  reading: BookReader[];
  read: BookReader[];
  readingCount: number;
  readCount: number;
}

export interface BookReview extends Review {
  id: string;
  author?: ReaderSummary;
  rating?: number;
  writtenAt: string;
  helpfulCount: number;
  isHelpful: boolean;
}

export interface BookReviews {
  own?: Review;
  ownHelpfulCount: number;
  reviews: BookReview[];
}

export interface GoalProgress {
  target: number;
  finishedCount: number;
}

export interface ReadingGoal {
  year: number;
  target?: number;
  finishedCount: number;
}
