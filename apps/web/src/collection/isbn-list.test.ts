import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addToList, MAX_BOOKS_AT_ONCE, readPastedIsbns } from './isbn-list';

const DUNE = '9788466356961';
const IT = '9788497596671';
const DIARY = '9788491677161';

test('reads ISBNs one per line, or separated by commas, semicolons or spaces', () => {
  assert.deepEqual(readPastedIsbns(`${DUNE}\n${IT}, ${DIARY}`), {
    isbns: [DUNE, IT, DIARY],
    invalid: [],
  });
  assert.deepEqual(readPastedIsbns(`${DUNE} ${IT}\t\n\n;${DIARY};`).isbns, [DUNE, IT, DIARY]);
});

test('takes ISBNs written with hyphens or spaces, and those of ten digits', () => {
  assert.deepEqual(readPastedIsbns('978-84-663-5696-1\n978 84 975 9667 1\n8497596676').isbns, [
    DUNE,
    IT,
    IT,
  ]);
});

test('sets apart what is not an ISBN', () => {
  assert.deepEqual(readPastedIsbns(`${DUNE}\nDune\n9788466356962, ${IT} nope`), {
    isbns: [DUNE],
    invalid: ['Dune', '9788466356962', `${IT} nope`],
  });
  assert.deepEqual(readPastedIsbns('  \n , '), { isbns: [], invalid: [] });
});

test('puts the newest first and keeps each book once', () => {
  const first = addToList([], [DUNE, IT]);
  assert.deepEqual(first, { list: [IT, DUNE], added: [DUNE, IT], repeated: [], left: [] });

  const second = addToList(first.list, [DUNE, DIARY, DIARY]);
  assert.deepEqual(second, {
    list: [DIARY, IT, DUNE],
    added: [DIARY],
    repeated: [DUNE, DIARY],
    left: [],
  });
});

test('leaves out what does not fit in one sending', () => {
  const full = Array.from({ length: MAX_BOOKS_AT_ONCE }, (_, index) => String(index));

  const change = addToList(full, [DUNE, '0']);

  assert.deepEqual(change.left, [DUNE]);
  assert.deepEqual(change.repeated, ['0']);
  assert.equal(change.list.length, MAX_BOOKS_AT_ONCE);
});
