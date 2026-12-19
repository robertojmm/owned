import type { ReadingPrimitives, ReadingStatus } from '@owned/reading-domain';
import type { ReadingChange } from '@owned/sync-protocol';

import type { BookDetails } from '../collection/types';

export interface BookReadings {
  bookId: string;
  status: ReadingStatus;
  rating?: number;
  readings: ReadingPrimitives[];
}

export type NewReadingChange = ReadingChange & { book?: BookDetails };
