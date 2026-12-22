import assert from 'node:assert/strict';
import { test } from 'node:test';

import { reviewYear, type YearReading } from './year-in-review';

const finished = (
  bookId: string,
  finishedOn: string,
  details: Partial<YearReading<string>> = {},
): YearReading<string> => ({
  book: bookId,
  bookId,
  authors: [],
  finishedOn,
  isReread: false,
  isShown: true,
  ...details,
});

test('counts the books and the readings of each month', () => {
  const review = reviewYear([
    finished('a', '2026-01-10'),
    finished('b', '2026-01-31'),
    finished('a', '2026-12-01', { isReread: true }),
  ]);

  assert.equal(review.readCount, 2);
  assert.deepEqual(review.months, [2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]);
  assert.equal(review.rereadCount, 1);
});

test('adds up only the pages it knows, telling of how many books', () => {
  assert.deepEqual(
    reviewYear([
      finished('a', '2026-02-01', { pageCount: 300 }),
      finished('b', '2026-03-01'),
      finished('c', '2026-04-01', { pageCount: 120 }),
    ]).pages,
    { total: 420, bookCount: 2 },
  );
  assert.equal(reviewYear([finished('a', '2026-02-01')]).pages, undefined);
});

test('averages each rated book once and picks the favourites', () => {
  const review = reviewYear([
    finished('a', '2026-01-01', { rating: 4 }),
    finished('b', '2026-02-01', { rating: 5 }),
    finished('a', '2026-03-01', { rating: 4, isReread: true }),
    finished('c', '2026-04-01', { rating: 2 }),
    finished('d', '2026-05-01', { rating: 4 }),
    finished('e', '2026-06-01', { rating: 4 }),
  ]);

  assert.equal(review.averageRating, 19 / 5);
  assert.deepEqual(review.favorites, ['b', 'e', 'd']);
});

test('names the author with the most books, if there are two at least', () => {
  assert.deepEqual(
    reviewYear([
      finished('a', '2026-01-01', { authors: ['Le Guin'] }),
      finished('b', '2026-02-01', { authors: ['Le Guin', 'Le Guin'] }),
      finished('c', '2026-03-01', { authors: ['Calvino'] }),
    ]).topAuthor,
    { name: 'Le Guin', count: 2 },
  );
  assert.equal(
    reviewYear([finished('a', '2026-01-01', { authors: ['Calvino'] })]).topAuthor,
    undefined,
  );
});

test('tells the fastest and the longest readings, counting both ends', () => {
  const review = reviewYear([
    finished('a', '2026-01-03', { startedOn: '2026-01-01' }),
    finished('b', '2026-03-31', { startedOn: '2025-12-31' }),
    finished('c', '2026-04-01'),
  ]);

  assert.deepEqual(review.fastest, { book: 'a', days: 3 });
  assert.deepEqual(review.longest, { book: 'b', days: 91 });
  assert.equal(
    reviewYear([finished('a', '2026-01-03', { startedOn: '2026-01-01' })]).fastest,
    undefined,
  );
});

test('counts the hidden books but never names them', () => {
  const review = reviewYear([
    finished('a', '2026-01-01', { authors: ['Calvino'], rating: 5, startedOn: '2026-01-01' }),
    finished('secret', '2026-02-01', {
      authors: ['Calvino'],
      rating: 5,
      startedOn: '2026-01-01',
      isShown: false,
    }),
    finished('b', '2026-03-01', { startedOn: '2026-02-20' }),
  ]);

  assert.equal(review.readCount, 3);
  assert.deepEqual(
    review.books.map(({ book }) => book),
    ['a', 'b'],
  );
  assert.deepEqual(review.favorites, ['a']);
  assert.equal(review.topAuthor, undefined);
  assert.deepEqual(review.longest, { book: 'b', days: 10 });
});
