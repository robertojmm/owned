import type { UserId } from '@owned/shared-kernel';

export interface YearReadingRecord {
  bookId: string;
  title: string;
  authors: readonly string[];
  coverUrl: string | null;
  isPrivate: boolean;
  startedOn: string | null;
  finishedOn: string;
  rating: number | null;
  pageCount: number | null;
  isbnToLookUp: string | null;
  isReread: boolean;
}

export interface YearCount {
  year: number;
  count: number;
}

export abstract class YearInReviewReader {
  abstract findReadings(userId: UserId, year: number): Promise<YearReadingRecord[]>;
  abstract countByYear(userId: UserId): Promise<YearCount[]>;
  abstract countAdded(userId: UserId, year: number): Promise<number>;
  abstract countUndated(userId: UserId): Promise<number>;
}
