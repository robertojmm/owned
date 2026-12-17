import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { ShelfEntry } from '../ports/shelf-reader';
import { toShelfBooks } from './shelf-book';

const dune = { id: 'dune', title: 'Dune', authors: ['Frank Herbert'], isManual: false };
const addedAt = new Date('2026-12-17T10:00:00Z');

const entry = (id: string, details: Partial<ShelfEntry> = {}): ShelfEntry => ({
  id,
  addedAt,
  isbn: undefined,
  label: undefined,
  book: dune,
  edition: undefined,
  ...details,
});

const edition = (title: string, coverUrl?: string) => ({
  title,
  coverUrl,
  publisher: 'Nova',
  publishedYear: 2024,
});

test('puts together the editions of a book, where the newest one is', () => {
  const books = toShelfBooks([
    entry('1', { isbn: 'new', edition: edition('Duna') }),
    entry('2', { book: { ...dune, id: 'it', title: 'It' } }),
    entry('3', { isbn: 'old', edition: edition('Dune', 'https://cover') }),
  ]);

  assert.deepEqual(
    books.map(({ bookId, title, originalTitle }) => [bookId, title, originalTitle]),
    [
      ['dune', 'Duna', 'Dune'],
      ['it', 'It', undefined],
    ],
  );
  assert.equal(books[0].coverUrl, 'https://cover');
  assert.deepEqual(
    books[0].entries.map(({ isbn }) => isbn),
    ['new', 'old'],
  );
});

test('names a book without its edition as it was seen, or else by its original title', () => {
  const [seen] = toShelfBooks([entry('1', { label: { title: 'Duna', coverUrl: undefined } })]);

  assert.equal(seen.title, 'Duna');
  assert.equal(seen.originalTitle, 'Dune');
  assert.equal(toShelfBooks([entry('1')])[0].title, 'Dune');
});

test('keeps apart the books not identified yet', () => {
  const books = toShelfBooks([
    entry('1', { book: undefined, isbn: 'a' }),
    entry('2', { book: undefined, isbn: 'b' }),
  ]);

  assert.equal(books.length, 2);
  assert.equal(books[0].title, undefined);
  assert.deepEqual(books[0].authors, []);
});
