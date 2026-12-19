import { DomainException, Uuid } from '@owned/domain-driven-design-domain';
import { Rating, Reading, ReadingHistory } from '@owned/reading-domain';
import { BookId } from '@owned/shared-kernel';
import { Hlc, isReadingChange, type ReadingChange } from '@owned/sync-protocol';

import type { DeviceChange } from '../device/device-database';
import type { BookReadings } from './types';

export function applyReadingChanges(
  saved: readonly BookReadings[],
  changes: readonly DeviceChange[],
): readonly BookReadings[] {
  return changes
    .filter(change => isReadingChange(change))
    .filter(({ status }) => status !== 'rejected')
    .reduce((books, change) => {
      try {
        return applyReadingChange(books, change, new Date(Hlc.fromString(change.hlc).time));
      } catch (error) {
        if (error instanceof DomainException) {
          return books;
        }

        throw error;
      }
    }, saved);
}

export function applyReadingChange(
  books: readonly BookReadings[],
  change: ReadingChange,
  now: Date,
): readonly BookReadings[] {
  const book = books.find(({ bookId }) => bookId === change.bookId);
  const history = changeHistory(toHistory(change.bookId, book), change, now);
  const others = books.filter(other => other !== book);

  return history.readings.length > 0 ? [...others, toBookReadings(history)] : others;
}

function changeHistory(history: ReadingHistory, change: ReadingChange, now: Date): ReadingHistory {
  switch (change.type) {
    case 'save-reading':
      return history.withReading(Reading.fromPrimitives(change.reading), now);
    case 'remove-reading':
      return history.withoutReading(Uuid.fromString(change.readingId));
    case 'rate':
      return history.ratedWith(Rating.fromNumber(change.rating));
    case 'unrate':
      return history.withoutRating();
  }
}

function toHistory(bookId: string, book?: BookReadings): ReadingHistory {
  return new ReadingHistory(
    BookId.fromString(bookId),
    book?.readings.map(reading => Reading.fromPrimitives(reading)),
    book?.rating === undefined ? undefined : Rating.fromNumber(book.rating),
  );
}

function toBookReadings(history: ReadingHistory): BookReadings {
  return {
    bookId: history.bookId.toPrimitives(),
    status: history.status,
    rating: history.rating?.toPrimitives(),
    readings: history.newestFirst.map(reading => reading.toPrimitives()),
  };
}
