import type { ReadingPrimitives, ReadingStatus } from '@owned/reading-domain';
import type { ReadingChange } from '@owned/sync-protocol';

import type { BookDetails } from '../collection/types';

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
