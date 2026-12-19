import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { ShelfBook } from '../collection/types';
import type { BookReadings } from '../reading/types';
import { getProfileStats } from './get-profile-stats';

const TODAY = '2026-12-19';
const book = (bookId: string | undefined, ...authors: string[]): ShelfBook => ({
  bookId,
  authors,
  isManual: false,
  addedAt: '',
  entries: [],
});
const read = (bookId: string, rating: number | undefined, ...days: (string | undefined)[]) =>
  ({
    bookId,
    status: 'read',
    rating,
    readings: days.map((finishedOn, id) => ({ id: String(id), isFinished: true, finishedOn })),
  }) satisfies BookReadings;

test('counts books once, and readings as many times as they were finished', () => {
  const stats = getProfileStats(
    [book('dune'), book('it'), book('emma'), book('solaris'), book(undefined)],
    [
      read('dune', 5, '2026-03-01', '2020-01-01', undefined),
      read('it', 4, '2026-12-01'),
      { bookId: 'emma', status: 'reading', readings: [{ id: '1', isFinished: false }] },
    ],
    TODAY,
  );

  assert.equal(stats.readCount, 2);
  assert.equal(stats.readingCount, 1);
  assert.equal(stats.toReadCount, 2);
  assert.equal(stats.finishedThisYear, 2);
  assert.deepEqual(stats.years, [
    { year: '2026', count: 2 },
    { year: '2020', count: 1 },
  ]);
  assert.equal(stats.undatedCount, 1);
  assert.equal(stats.averageRating, 4.5);
  assert.deepEqual(stats.ratings, [0, 0, 0, 1, 1]);
});

test('leaves out the books no longer owned', () => {
  const stats = getProfileStats([], [read('dune', 5, '2026-03-01')], TODAY);

  assert.equal(stats.readCount, 0);
  assert.equal(stats.toReadCount, 0);
  assert.equal(stats.averageRating, undefined);
  assert.deepEqual(stats.years, []);
});

test('tells the authors with several books, from most to least', () => {
  const { authors } = getProfileStats(
    [
      book('1', 'King'),
      book('2', 'King', 'Straub'),
      book('3', 'Austen'),
      book('4', 'Herbert', 'Herbert'),
      book('5', 'Asimov'),
      book('6', 'Asimov'),
      book('7', 'Asimov'),
    ],
    [],
    TODAY,
  );

  assert.deepEqual(authors, [
    { name: 'Asimov', count: 3 },
    { name: 'King', count: 2 },
  ]);
});
