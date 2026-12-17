import assert from 'node:assert/strict';
import { test } from 'node:test';

import { arrangeShelf, type ShelfOrder, toShelfOrder } from './arrange-shelf';
import type { ShelfBook } from './types';

const book = (
  title: string | undefined,
  authors: string[],
  more: Partial<ShelfBook> = {},
): ShelfBook => ({
  bookId: title,
  title,
  authors,
  isManual: false,
  addedAt: '2026-12-17T10:00:00.000Z',
  entries: [],
  ...more,
});

const SHELF = [
  book('Ñoñerías', ['Ana Pérez']),
  book(undefined, [], { entries: [{ id: '1', isbn: '9788498724837' }] }),
  book('El mesías de Dune', ['Frank Herbert'], { originalTitle: 'Dune Messiah' }),
  book('Águila roja 10', ['Ana Pérez']),
  book('Águila roja 2', ['Ana Pérez']),
  book('Nada', ['Carmen Laforet']),
];

const arrange = (filter: string, order: ShelfOrder = 'recent') =>
  arrangeShelf(SHELF, { filter, order, language: 'es' }).map(({ title }) => title);

test('keeps the newest first unless told otherwise', () => {
  assert.deepEqual(
    arrange(''),
    SHELF.map(({ title }) => title),
  );
});

test('filters by title, original title, author or ISBN, whatever the accents', () => {
  assert.deepEqual(arrange('mesias'), ['El mesías de Dune']);
  assert.deepEqual(arrange('messiah HERBERT'), ['El mesías de Dune']);
  assert.deepEqual(arrange(' perez  10 '), ['Águila roja 10']);
  assert.deepEqual(arrange('978849872'), [undefined]);
  assert.deepEqual(arrange('dune king'), []);
});

test('sorts by title or author as people would, leaving the unknown for the end', () => {
  const byTitle = ['Águila roja 2', 'Águila roja 10', 'El mesías de Dune', 'Nada', 'Ñoñerías'];

  assert.deepEqual(arrange('', 'title'), [...byTitle, undefined]);
  assert.deepEqual(arrange('', 'author'), [
    'Águila roja 2',
    'Águila roja 10',
    'Ñoñerías',
    'Nada',
    'El mesías de Dune',
    undefined,
  ]);
});

test('reads the order from the address', () => {
  assert.equal(toShelfOrder('title'), 'title');
  assert.equal(toShelfOrder('size'), 'recent');
  assert.equal(toShelfOrder(null), 'recent');
});
