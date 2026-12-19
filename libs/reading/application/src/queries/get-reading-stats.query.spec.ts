import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Nullish } from '@owned/custom-types';
import { NotFoundException } from '@owned/domain-driven-design-application';
import { BookId, UserId } from '@owned/shared-kernel';

import { type ReadingCounts, ReadingStatsReader } from '../ports/reading-stats-reader';
import { GetReadingStatsQuery } from './get-reading-stats.query';

const input = {
  userId: UserId.generate().toPrimitives(),
  bookId: BookId.generate().toPrimitives(),
};

const statsOf = (counts: Nullish<ReadingCounts>) =>
  new GetReadingStatsQuery(
    new (class extends ReadingStatsReader {
      async find() {
        return counts;
      }
    })(),
  ).execute(input);

test('works out the average of the ratings', async () => {
  const ratings = new Map([
    [5, 2],
    [4, 1],
    [1, 1],
  ]);

  assert.deepEqual(await statsOf({ ratings, readingCount: 3, readCount: 9 }), {
    averageRating: 3.8,
    ratingCount: 4,
    ratings: [1, 0, 0, 1, 2],
    readingCount: 3,
    readCount: 9,
  });
});

test('has no average until somebody rates the book', async () => {
  const stats = await statsOf({ ratings: new Map(), readingCount: 0, readCount: 0 });

  assert.equal(stats.averageRating, undefined);
  assert.deepEqual(stats.ratings, [0, 0, 0, 0, 0]);
});

test('tells nothing about a book that the reader cannot see', async () => {
  await assert.rejects(statsOf(undefined), NotFoundException);
});
