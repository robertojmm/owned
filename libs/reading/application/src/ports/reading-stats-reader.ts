import type { Nullish } from '@owned/custom-types';
import type { BookId, UserId } from '@owned/shared-kernel';

export interface ReadingCounts {
  ratings: ReadonlyMap<number, number>;
  readingCount: number;
  readCount: number;
}

export abstract class ReadingStatsReader {
  abstract find(bookId: BookId, userId: UserId): Promise<Nullish<ReadingCounts>>;
}
