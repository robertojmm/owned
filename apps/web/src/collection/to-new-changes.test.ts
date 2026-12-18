import assert from 'node:assert/strict';
import { test } from 'node:test';

import { toNewChanges } from './to-new-changes';
import type { ShelfBook } from './types';

const label = { title: 'Duna', coverUrl: 'https://covers.example/1.jpg' };
const kept: ShelfBook = {
  bookId: 'dune',
  title: 'Dune',
  authors: ['Frank Herbert'],
  isManual: false,
  addedAt: '2026-01-01T00:00:00.000Z',
  entries: [{ id: 'a', isbn: '1', publisher: 'Debolsillo', publishedYear: 2021 }],
};

test('names the book only when its edition is unknown', () => {
  const [any] = toNewChanges({ type: 'want', bookId: 'dune', label });
  const [edition] = toNewChanges({ type: 'own', bookId: 'dune', isbn: '1', label });

  assert.deepEqual([any.type, any.list, any.bookId, any.label], ['add', 'wanted', 'dune', label]);
  assert.deepEqual([edition.list, edition.isbn, edition.label], ['owned', '1', undefined]);
  assert.equal(edition.book?.title, 'Duna');
});

test('leaves out of the name what the API would reject', () => {
  const nameAs = (title: string, coverUrl?: string) =>
    toNewChanges({ type: 'own', bookId: 'dune', label: { title, coverUrl } })[0].label;

  assert.deepEqual(nameAs('x'.repeat(600), 'http://covers.example/1.jpg'), {
    title: 'x'.repeat(500),
    coverUrl: undefined,
  });
  assert.equal(nameAs(' '), undefined);
});

test('describes the book with what is already on the device', () => {
  const [{ book }] = toNewChanges(
    { type: 'own', bookId: 'dune', isbn: '1' },
    { owned: [], wanted: [kept] },
  );

  assert.deepEqual(book, {
    title: 'Dune',
    originalTitle: undefined,
    authors: ['Frank Herbert'],
    isManual: false,
    coverUrl: undefined,
    publisher: 'Debolsillo',
    publishedYear: 2021,
  });
});

test('removes each entry from its own list', () => {
  const entries = [{ bookId: 'dune' }, { bookId: 'dune', isbn: '1' }];

  assert.deepEqual(toNewChanges({ type: 'unwant', entries }), [
    { type: 'remove', list: 'wanted', bookId: 'dune', isbn: undefined },
    { type: 'remove', list: 'wanted', bookId: 'dune', isbn: '1' },
  ]);
  assert.equal(toNewChanges({ type: 'disown', entries })[0].list, 'owned');
});
