import assert from 'node:assert/strict';
import { test } from 'node:test';

import { BookId } from '@owned/shared-kernel';

import { checkShelves, findOnShelves, findPending } from './check-shelves';
import type { ShelfBook } from './types';

const PAPERBACK = '9788466356961';
const OLD_PAPERBACK = '9788497596671';
const UNKNOWN = '9788491677161';
const newId = () => BookId.generate().toPrimitives();

function shelfBook(isbn: string | undefined, changes: Partial<ShelfBook> = {}): ShelfBook {
  return {
    bookId: newId(),
    title: 'Dune Messiah',
    authors: [],
    isManual: false,
    addedAt: '2026-01-01T00:00:00.000Z',
    entries: [{ id: newId(), isbn }],
    ...changes,
  };
}

test('tells the edition owned, another one and a book that is not there', () => {
  const dune = shelfBook(PAPERBACK);
  const shelves = { owned: [dune], wanted: [] };

  const same = checkShelves(shelves, { isbn: PAPERBACK });
  assert.equal(same.ownership, 'this-edition');
  assert.deepEqual(same.ownedBooks, [
    { id: dune.entries[0].id, bookId: dune.bookId, isbn: PAPERBACK },
  ]);

  const other = checkShelves(shelves, { bookId: dune.bookId, isbn: OLD_PAPERBACK });
  assert.equal(other.ownership, 'another-edition');
  assert.equal(checkShelves(shelves, { isbn: UNKNOWN }).ownership, 'not-owned');
});

test('knows the book of an edition from either list', () => {
  const owned = shelfBook(PAPERBACK);
  const wanted = shelfBook(OLD_PAPERBACK, { bookId: owned.bookId });

  const check = checkShelves({ owned: [owned], wanted: [wanted] }, { isbn: OLD_PAPERBACK });

  assert.equal(check.ownership, 'another-edition');
  assert.equal(check.isWanted, true);
});

test('tells the wishes for any edition and for a given one', () => {
  const any = shelfBook(undefined);
  const given = shelfBook(PAPERBACK);
  const shelves = { owned: [], wanted: [any, given] };

  assert.equal(checkShelves(shelves, { bookId: any.bookId, isbn: UNKNOWN }).isWanted, true);
  assert.equal(checkShelves(shelves, { isbn: PAPERBACK }).isWanted, true);
  assert.equal(
    checkShelves(shelves, { bookId: given.bookId, isbn: OLD_PAPERBACK }).isWanted,
    false,
  );
});

test('tells a book owned without knowing its edition', () => {
  const book = shelfBook(undefined);
  const check = checkShelves(
    { owned: [book], wanted: [] },
    { bookId: book.bookId, isbn: PAPERBACK },
  );

  assert.equal(check.ownership, 'unknown-edition');
});

test('checks and lists the books kept with just their ISBN', () => {
  const pending = shelfBook(UNKNOWN, { bookId: undefined, title: undefined });
  const shelves = { owned: [pending], wanted: [shelfBook(PAPERBACK)] };

  assert.equal(checkShelves(shelves, { isbn: UNKNOWN }).ownership, 'this-edition');
  assert.equal(findOnShelves(shelves, { isbn: UNKNOWN }), pending);
  assert.deepEqual(findPending(shelves), [
    { id: pending.entries[0].id, isbn: UNKNOWN, list: 'own' },
  ]);
});
