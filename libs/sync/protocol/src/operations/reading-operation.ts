import { Uuid } from '@owned/domain-driven-design-domain';
import { Rating, Reading, type ReadingPrimitives } from '@owned/reading-domain';
import { BookId } from '@owned/shared-kernel';

import {
  createRatingKey,
  createReadingKey,
  type ReadingState,
  toReadingDates,
} from '../readings/reading-state';
import { Hlc } from '../value-objects/hlc.value-object';
import type { Operation } from './operation';

export type ReadingChange = { bookId: string } & (
  | { type: 'save-reading'; reading: ReadingPrimitives }
  | { type: 'remove-reading'; readingId: string }
  | { type: 'rate'; rating: number }
  | { type: 'unrate' }
);

export type ReadingOperation = ReadingChange & { id: string; hlc: string };

export type DeviceOperation = Operation | ReadingOperation;

export function isReadingChange<Change extends { type: string }>(
  change: Change,
): change is Extract<Change, { type: ReadingChange['type'] }> {
  return change.type !== 'add' && change.type !== 'remove';
}

export function toReadingState(operation: ReadingOperation): ReadingState {
  const bookId = BookId.fromString(operation.bookId).toPrimitives();
  const hlc = Hlc.fromString(operation.hlc).toPrimitives();

  switch (operation.type) {
    case 'save-reading': {
      const { id, ...dates } = Reading.fromPrimitives(operation.reading).toPrimitives();

      return { key: createReadingKey(bookId, id), bookId, value: toReadingDates(dates), hlc };
    }
    case 'remove-reading': {
      const id = Uuid.fromString(operation.readingId).toPrimitives();

      return { key: createReadingKey(bookId, id), bookId, value: null, hlc };
    }
    case 'rate':
      return {
        key: createRatingKey(bookId),
        bookId,
        value: Rating.fromNumber(operation.rating).toPrimitives(),
        hlc,
      };
    case 'unrate':
      return { key: createRatingKey(bookId), bookId, value: null, hlc };
  }
}
