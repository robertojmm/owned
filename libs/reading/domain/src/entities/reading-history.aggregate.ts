import type { Nullish } from '@owned/custom-types';
import { AggregateRoot, type Uuid } from '@owned/domain-driven-design-domain';
import type { BookId } from '@owned/shared-kernel';

import { AlreadyReadingException } from '../exceptions/already-reading.exception';
import { InvalidReadingDatesException } from '../exceptions/invalid-reading-dates.exception';
import { NotReadException } from '../exceptions/not-read.exception';
import type { Rating } from '../value-objects/rating.value-object';
import type { Reading } from './reading.entity';

export type ReadingStatus = 'to-read' | 'reading' | 'read';

export class ReadingHistory extends AggregateRoot<BookId> {
  constructor(
    readonly bookId: BookId,
    readonly readings: readonly Reading[] = [],
    readonly rating?: Nullish<Rating>,
  ) {
    super(bookId);

    if (readings.filter(({ isFinished }) => !isFinished).length > 1) {
      throw new AlreadyReadingException();
    }
    if (rating && !this.isRead) {
      throw new NotReadException();
    }
  }

  get isRead(): boolean {
    return this.readings.some(({ isFinished }) => isFinished);
  }

  get status(): ReadingStatus {
    if (this.readings.some(({ isFinished }) => !isFinished)) {
      return 'reading';
    }

    return this.isRead ? 'read' : 'to-read';
  }

  get newestFirst(): Reading[] {
    return [...this.readings].sort(
      (a, b) =>
        Number(a.isFinished) - Number(b.isFinished) ||
        dateOf(b).localeCompare(dateOf(a)) ||
        a.id.toPrimitives().localeCompare(b.id.toPrimitives()),
    );
  }

  withReading(reading: Reading, now: Date): ReadingHistory {
    if (reading.isInFuture(now)) {
      throw new InvalidReadingDatesException('A reading cannot be in the future');
    }

    return this.withReadings([
      ...this.readings.filter(({ id }) => !id.isEqualTo(reading.id)),
      reading,
    ]);
  }

  withoutReading(readingId: Uuid): ReadingHistory {
    return this.withReadings(this.readings.filter(({ id }) => !id.isEqualTo(readingId)));
  }

  ratedWith(rating: Rating): ReadingHistory {
    return new ReadingHistory(this.bookId, this.readings, rating);
  }

  withoutRating(): ReadingHistory {
    return new ReadingHistory(this.bookId, this.readings);
  }

  private withReadings(readings: readonly Reading[]): ReadingHistory {
    const isStillRead = readings.some(({ isFinished }) => isFinished);

    return new ReadingHistory(this.bookId, readings, isStillRead ? this.rating : undefined);
  }
}

function dateOf(reading: Reading): string {
  return reading.lastKnownDate?.toPrimitives() ?? '';
}
