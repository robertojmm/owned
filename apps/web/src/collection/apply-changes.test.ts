import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { BookId } from '@owned/shared-kernel';

import type { EntryDeviceChange } from '../device/device-database';
import { applyChanges } from './apply-changes';
import { checkShelves, type Shelves } from './check-shelves';
import type { ShelfBook, ShelfList } from './types';

const PAPERBACK = '9788466356961';
const OLD_PAPERBACK = '9788497596671';
const newId = () => BookId.generate().toPrimitives();
const DUNE = newId();
const DEVICE = newId();

let moment = 1_800_000_000_000;

function change(
  type: EntryDeviceChange['type'],
  list: ShelfList,
  reference: { bookId?: string; isbn?: string },
  rest: Partial<EntryDeviceChange> = {},
): EntryDeviceChange {
  moment += 1;

  return {
    id: newId(),
    userId: 'reader',
    status: 'pending',
    type,
    list,
    ...reference,
    hlc: `00${moment}-00000-${DEVICE}`,
    ...rest,
  };
}

const shelfBook = (bookId?: string, isbn?: string): ShelfBook => ({
  bookId,
  title: 'Dune',
  authors: ['Frank Herbert'],
  isManual: false,
  addedAt: '2026-01-01T00:00:00.000Z',
  entries: [{ id: newId(), isbn }],
});
const empty: Shelves = { owned: [], wanted: [] };
const isbnsOf = (books: readonly ShelfBook[]) =>
  books.flatMap(({ entries }) => entries.map(({ isbn }) => isbn));

describe('Changes not sent yet', () => {
  test('change the formats of a book already kept, where it is', () => {
    const kept = { ...shelfBook(DUNE, PAPERBACK), addedAt: '2020-01-01T00:00:00.000Z' };
    const saved = { ...empty, owned: [shelfBook(newId()), kept] };
    const shelves = applyChanges(saved, [
      change('add', 'owned', { bookId: DUNE, isbn: PAPERBACK }, { formats: ['ebook'] }),
    ]);

    assert.equal(shelves.owned[1].addedAt, kept.addedAt);
    assert.deepEqual(shelves.owned[1].entries[0].formats, ['ebook']);
    assert.deepEqual(checkShelves(shelves, { isbn: PAPERBACK }).formats, ['ebook']);
  });

  test('keep a new book in the formats chosen, or in paper', () => {
    const inEbook = applyChanges(empty, [
      change('add', 'owned', { isbn: PAPERBACK }, { formats: ['ebook'] }),
    ]);
    const inPaper = applyChanges(empty, [change('add', 'owned', { isbn: OLD_PAPERBACK })]);

    assert.deepEqual(checkShelves(inEbook, { isbn: PAPERBACK }).formats, ['ebook']);
    assert.deepEqual(checkShelves(inPaper, { isbn: OLD_PAPERBACK }).formats, ['paper']);
  });

  test('are seen at once, the newest first', () => {
    const added = change('add', 'owned', { isbn: PAPERBACK }, { book: shelfBook(DUNE) });
    const shelves = applyChanges({ ...empty, owned: [shelfBook(newId())] }, [added]);

    assert.equal(shelves.owned.length, 2);
    assert.equal(shelves.owned[0].title, 'Dune');
    assert.equal(shelves.owned[0].addedAt, new Date(moment).toISOString());
    assert.equal(checkShelves(shelves, { isbn: PAPERBACK }).ownership, 'this-edition');
  });

  test('follow the rules of the collection: owning a book fulfils its wishes', () => {
    const shelves = applyChanges({ owned: [], wanted: [shelfBook(DUNE)] }, [
      change('add', 'owned', { bookId: DUNE, isbn: PAPERBACK }),
    ]);

    assert.deepEqual(isbnsOf(shelves.owned), [PAPERBACK]);
    assert.deepEqual(shelves.wanted, []);
  });

  test('telling the edition replaces the book kept without it, and a new one joins it', () => {
    const shelves = applyChanges({ ...empty, owned: [shelfBook(DUNE)] }, [
      change('add', 'owned', { bookId: DUNE, isbn: PAPERBACK }),
      change('add', 'owned', { bookId: DUNE, isbn: OLD_PAPERBACK }),
    ]);

    assert.equal(shelves.owned.length, 1);
    assert.deepEqual(isbnsOf(shelves.owned), [OLD_PAPERBACK, PAPERBACK]);
  });

  test('keep the details the server gave, even if repeated over newer lists', () => {
    const owned = [shelfBook(DUNE, PAPERBACK)];
    owned[0].entries[0].publisher = 'Debolsillo';
    const reference = { bookId: DUNE, isbn: PAPERBACK };
    const shelves = applyChanges({ ...empty, owned }, [
      change('remove', 'owned', reference),
      change('add', 'wanted', reference),
      change('add', 'owned', reference),
    ]);

    assert.deepEqual(shelves.wanted, []);
    assert.equal(shelves.owned.length, 1);
    assert.equal(shelves.owned[0].title, 'Dune');
    assert.equal(shelves.owned[0].entries[0].publisher, 'Debolsillo');
  });

  test('do not repeat a book, nor want one already owned', () => {
    const owned = [shelfBook(DUNE, PAPERBACK)];
    const shelves = applyChanges({ ...empty, owned }, [
      change('add', 'owned', { isbn: PAPERBACK }),
      change('add', 'wanted', { bookId: DUNE }),
    ]);

    assert.deepEqual(shelves, { owned, wanted: [] });
  });

  test('complete an entry without changing its id', () => {
    const pending = shelfBook(undefined, PAPERBACK);
    const shelves = applyChanges({ ...empty, owned: [pending] }, [
      change('add', 'owned', { bookId: DUNE, isbn: PAPERBACK }),
    ]);

    assert.equal(shelves.owned.length, 1);
    assert.equal(shelves.owned[0].bookId, DUNE);
    assert.equal(shelves.owned[0].entries[0].id, pending.entries[0].id);
  });

  test('remove only the edition given, also one just added', () => {
    const both = {
      ...shelfBook(DUNE, PAPERBACK),
      entries: [
        { id: newId(), isbn: PAPERBACK },
        { id: newId(), isbn: OLD_PAPERBACK },
      ],
    };
    const wanted = [shelfBook(newId())];
    const shelves = applyChanges({ owned: [both], wanted }, [
      change('remove', 'owned', { isbn: PAPERBACK }),
      change('add', 'wanted', { isbn: '9788491677161' }),
      change('remove', 'wanted', { isbn: '9788491677161' }),
    ]);

    assert.deepEqual(isbnsOf(shelves.owned), [OLD_PAPERBACK]);
    assert.deepEqual(shelves.wanted, wanted);
  });

  test('disappear once rejected, and stay while accepted but not confirmed', () => {
    const statusOf = (status: EntryDeviceChange['status']) =>
      applyChanges(empty, [change('add', 'owned', { isbn: PAPERBACK }, { status })]).owned.length;

    assert.equal(statusOf('rejected'), 0);
    assert.equal(statusOf('accepted'), 1);
  });
});
