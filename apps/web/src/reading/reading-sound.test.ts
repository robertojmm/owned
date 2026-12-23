import assert from 'node:assert/strict';
import { test } from 'node:test';

import { readingSoundOf } from './reading-sound';
import type { BookReadings } from './types';

const bookId = '0b2f2b52-2d6e-4b8e-9a51-6a3c8d1f7e10';
const id = '3b81b6f4-941e-4af8-a860-f5214d76bd4a';
const reading: BookReadings = {
  bookId,
  status: 'reading',
  readings: [{ id, isFinished: false, startedOn: '2026-12-01' }],
};
const finish = (finishedOn?: string) =>
  ({
    type: 'save-reading',
    bookId,
    reading: { id, isFinished: true, startedOn: '2026-12-01', ...(finishedOn && { finishedOn }) },
  }) as const;

test('sounds when a book is finished, and louder when it reaches the goal', () => {
  assert.deepEqual(readingSoundOf(finish('2026-12-23'), [reading], undefined, 2026), {
    name: 'finished',
  });
  assert.deepEqual(
    readingSoundOf(
      finish('2026-12-23'),
      [reading],
      { year: 2026, target: 3, finishedCount: 2 },
      2026,
    ),
    { name: 'goal' },
  );
  assert.deepEqual(
    readingSoundOf(
      finish('2025-06-01'),
      [reading],
      { year: 2026, target: 3, finishedCount: 2 },
      2026,
    ),
    { name: 'finished' },
  );
  assert.deepEqual(
    readingSoundOf(
      finish('2026-12-23'),
      [reading],
      { year: 2026, target: 3, finishedCount: 3 },
      2026,
    ),
    { name: 'finished' },
  );
});

test('stays quiet when a finished reading only changes its dates, and counts the stars', () => {
  const read: BookReadings = { ...reading, status: 'read', readings: [{ id, isFinished: true }] };

  assert.equal(readingSoundOf(finish('2026-12-20'), [read], undefined, 2026), undefined);
  assert.equal(
    readingSoundOf(
      { type: 'save-reading', bookId, reading: { id, isFinished: false, page: 3, pages: 9 } },
      [reading],
      undefined,
      2026,
    ),
    undefined,
  );
  assert.deepEqual(readingSoundOf({ type: 'rate', bookId, rating: 4 }, [read], undefined, 2026), {
    name: 'stars',
    count: 4,
  });
});
