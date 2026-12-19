import { ValueObject } from '@owned/domain-driven-design-domain';

import { InvalidReadingDatesException } from '../exceptions/invalid-reading-dates.exception';

const FORMAT = /^\d{4}-\d{2}-\d{2}$/;
const EARLIEST_TIME_ZONE_OFFSET_IN_MS = 14 * 60 * 60 * 1_000;

export class ReadingDate extends ValueObject<{ value: string }> {
  static fromString(value: string): ReadingDate {
    if (!FORMAT.test(value) || !isInCalendar(value)) {
      throw new InvalidReadingDatesException(`Invalid date: '${value}'`);
    }

    return new ReadingDate({ value });
  }

  isAfter(other: ReadingDate): boolean {
    return this.props.value > other.props.value;
  }

  isInFuture(now: Date): boolean {
    return this.props.value > toDay(new Date(now.getTime() + EARLIEST_TIME_ZONE_OFFSET_IN_MS));
  }

  toPrimitives(): string {
    return this.props.value;
  }
}

function isInCalendar(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`);

  return !Number.isNaN(date.getTime()) && toDay(date) === value;
}

function toDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}
