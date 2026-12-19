import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { BookReadings } from '../reading/types';
import { filterShelf, toShelfFilter } from './shelf-filter';
import type { ShelfBook } from './types';

function book(name: string, changes: Partial<ShelfBook>): ShelfBook {
  return {
    bookId: name,
    title: name,
    authors: [],
    isManual: false,
    addedAt: '2026-01-01T00:00:00.000Z',
    entries: [{ id: `${name}-entry`, isbn: '9788466356961' }],
    ...changes,
  };
}

const withEdition = book('Dune', {});
const withoutEdition = book('It', { entries: [{ id: 'it-entry' }] });
const completing = book('pending', { bookId: undefined, title: undefined });
const manual = book('Zine', { isManual: true, entries: [{ id: 'zine-entry' }] });
const shelf = [withEdition, withoutEdition, completing, manual];

test('shows every book by default', () => {
  assert.deepEqual(filterShelf(shelf, 'all'), shelf);
});

test('shows the books whose edition is unknown', () => {
  assert.deepEqual(filterShelf(shelf, 'withoutEdition'), [withoutEdition]);
});

test('shows the books still being completed', () => {
  assert.deepEqual(filterShelf(shelf, 'completing'), [completing]);
});

test('shows the books added by hand', () => {
  assert.deepEqual(filterShelf(shelf, 'manual'), [manual]);
});

test('tells the books apart by their readings', () => {
  const reading = (bookId: string, status: BookReadings['status'], finished: boolean[]) =>
    [
      bookId,
      { bookId, status, readings: finished.map((isFinished, id) => ({ id: `${id}`, isFinished })) },
    ] as const;
  const readings = new Map<string, BookReadings>([
    reading('Dune', 'read', [true]),
    reading('It', 'reading', [false, true]),
    reading('Zine', 'reading', [false]),
  ]);

  assert.deepEqual(filterShelf(shelf, 'toRead', readings), [completing]);
  assert.deepEqual(filterShelf(shelf, 'reading', readings), [withoutEdition, manual]);
  assert.deepEqual(filterShelf(shelf, 'read', readings), [withEdition, withoutEdition]);
});

test('falls back to every book for an unknown filter', () => {
  assert.equal(toShelfFilter('manual'), 'manual');
  assert.equal(toShelfFilter('everything'), 'all');
  assert.equal(toShelfFilter(null), 'all');
});
