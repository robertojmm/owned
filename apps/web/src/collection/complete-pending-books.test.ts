import assert from 'node:assert/strict';
import { test } from 'node:test';

import { completePendingBooks } from './complete-pending-books';
import type { PendingBook } from './types';

const books: PendingBook[] = ['1', '2', '3'].map(isbn => ({ id: isbn, isbn, list: 'own' }));

test('completes the books that are known by now, and tells which are not', async () => {
  const done: [string, string][] = [];

  const completion = await completePendingBooks(books, {
    findBookId: async isbn => (isbn === '2' ? undefined : `book-${isbn}`),
    complete: async ({ isbn }, bookId) => {
      done.push([isbn, bookId]);
    },
  });

  assert.deepEqual(done, [
    ['1', 'book-1'],
    ['3', 'book-3'],
  ]);
  assert.deepEqual(completion, { completed: 2, unknownIsbns: ['2'] });
});

test('stops asking as soon as something fails, keeping what was done', async () => {
  const asked: string[] = [];

  const completion = await completePendingBooks(books, {
    findBookId: async isbn => {
      asked.push(isbn);

      if (isbn === '2') {
        throw new Error('down');
      }

      return 'book';
    },
    complete: async () => {},
  });

  assert.deepEqual(asked, ['1', '2']);
  assert.deepEqual(completion, { completed: 1, unknownIsbns: [] });
});
