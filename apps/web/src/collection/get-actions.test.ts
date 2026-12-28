import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getActions } from './get-actions';
import type { CheckResult } from './types';

const ISBN = '9788466356961';
const OTHER_ISBN = '9788497596671';

const BOOK = { bookId: 'dune' };
const EDITION = { ...BOOK, isbn: ISBN };

const check = (result: Partial<CheckResult>): CheckResult => ({
  ownership: 'not-owned',
  isWanted: false,
  formats: [],
  ownedBooks: [],
  wantedBooks: [],
  ...result,
});

test('a book that is not owned can be owned or wanted in either way', () => {
  assert.deepEqual(getActions(check({}), EDITION), {
    canOwn: true,
    canWantAnyEdition: true,
    canWantThisEdition: true,
    entriesToDisown: [],
    entriesToUnwant: [],
  });
});

test('the edition that is owned can only be removed', () => {
  const ownedBooks = [
    { id: 'this', isbn: ISBN },
    { id: 'other', isbn: OTHER_ISBN },
  ];

  assert.deepEqual(getActions(check({ ownership: 'this-edition', ownedBooks }), EDITION), {
    canOwn: false,
    canWantAnyEdition: false,
    canWantThisEdition: false,
    entriesToDisown: [EDITION],
    entriesToUnwant: [],
  });
});

test('owning another edition leaves wanting this one only', () => {
  for (const ownership of ['another-edition', 'unknown-edition'] as const) {
    const actions = getActions(
      check({ ownership, ownedBooks: [{ id: 'other', isbn: OTHER_ISBN }] }),
      EDITION,
    );

    assert.ok(actions.canOwn);
    assert.ok(actions.canWantThisEdition);
    assert.ok(!actions.canWantAnyEdition);
    assert.deepEqual(actions.entriesToDisown, []);
  }
});

test('stops wanting this book without touching the wishes for other editions', () => {
  const wantedBooks = [
    { id: 'any' },
    { id: 'this', isbn: ISBN },
    { id: 'other', isbn: OTHER_ISBN },
  ];
  const actions = getActions(check({ isWanted: true, wantedBooks }), EDITION);

  assert.deepEqual(actions.entriesToUnwant, [{ ...BOOK, isbn: undefined }, EDITION]);
  assert.ok(!actions.canWantAnyEdition);
  assert.ok(!actions.canWantThisEdition);
});

test('a book without its edition can be added once, and removed', () => {
  const isOwned = check({ ownership: 'unknown-edition', ownedBooks: [{ id: 'unknown' }] });

  assert.deepEqual(getActions(check({}), BOOK), {
    canOwn: true,
    canWantAnyEdition: true,
    canWantThisEdition: false,
    entriesToDisown: [],
    entriesToUnwant: [],
  });
  assert.ok(!getActions(isOwned, BOOK).canOwn);
  assert.deepEqual(getActions(isOwned, BOOK).entriesToDisown, [{ ...BOOK, isbn: undefined }]);
  assert.deepEqual(getActions(isOwned, EDITION).entriesToDisown, []);
});

test('a book not identified yet is owned or wanted by its ISBN', () => {
  const actions = getActions(check({}), { isbn: ISBN });

  assert.ok(actions.canOwn);
  assert.ok(actions.canWantThisEdition);
  assert.ok(!actions.canWantAnyEdition);
});
