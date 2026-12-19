import type { Nullish } from '@owned/custom-types';
import type { ReadingHistory, ReadingPrimitives, ReadingStatus } from '@owned/reading-domain';

export interface ReadingHistoryView {
  bookId: string;
  status: ReadingStatus;
  rating: Nullish<number>;
  readings: ReadingPrimitives[];
}

export function toReadingHistoryView(history: ReadingHistory): ReadingHistoryView {
  return {
    bookId: history.bookId.toPrimitives(),
    status: history.status,
    rating: history.rating?.toPrimitives(),
    readings: history.newestFirst.map(reading => reading.toPrimitives()),
  };
}
