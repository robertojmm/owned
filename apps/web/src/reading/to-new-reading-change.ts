import { Reading } from '@owned/reading-domain';
import type { ReadingChange } from '@owned/sync-protocol';

import type { Shelves } from '../collection/check-shelves';
import { describeBook } from '../collection/to-new-changes';
import { applyReadingChange } from './apply-reading-changes';
import type { BookReadings, NewReadingChange } from './types';

export function toNewReadingChange(
  change: ReadingChange,
  books: readonly BookReadings[],
  shelves: Shelves | undefined,
  now: Date,
): NewReadingChange {
  applyReadingChange(books, change, now);
  const book = describeBook({ bookId: change.bookId }, undefined, shelves);

  return change.type === 'save-reading'
    ? { ...change, reading: Reading.fromPrimitives(change.reading).toPrimitives(), book }
    : { ...change, book };
}
