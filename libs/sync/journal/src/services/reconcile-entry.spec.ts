import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import type { EntryState } from '@owned/sync-protocol';

import { reconcileEntry } from './reconcile-entry';

const entry = { key: 'owned:isbn:9788466356961', list: 'owned', isbn: '9788466356961' } as const;
const kept: EntryState = { ...entry, isKept: { value: true, hlc: 'before' } };
const now = () => 'now';

describe('reconcileEntry', () => {
  test('writes down a new entry', () => {
    assert.deepEqual(reconcileEntry(entry, undefined, { bookId: 'dune' }, now), {
      ...entry,
      isKept: { value: true, hlc: 'now' },
      bookId: { value: 'dune', hlc: 'now' },
    });
  });

  test('writes down a removal, and what was known of the book', () => {
    const known = { ...kept, bookId: { value: 'dune', hlc: 'before' } };

    assert.deepEqual(reconcileEntry(entry, known, undefined, now), {
      ...known,
      isKept: { value: false, hlc: 'now' },
    });
  });

  test('identifying a book is not a new decision on keeping it', () => {
    assert.deepEqual(reconcileEntry(entry, kept, { bookId: 'dune' }, now), {
      ...kept,
      bookId: { value: 'dune', hlc: 'now' },
    });
  });

  test('leaves alone what has not changed', () => {
    const label = { title: 'Dune', coverUrl: 'https://covers/1' };
    const labelled = {
      ...kept,
      label: { value: { coverUrl: label.coverUrl, title: label.title }, hlc: 'before' },
    };

    assert.equal(reconcileEntry(entry, labelled, { label }, now), labelled);
    assert.equal(reconcileEntry(entry, undefined, undefined, now), undefined);
  });

  test('writes down the formats only once they are other than paper', () => {
    assert.equal(reconcileEntry(entry, kept, { formats: ['paper'] }, now), kept);
    assert.deepEqual(reconcileEntry(entry, kept, { formats: ['ebook'] }, now), {
      ...kept,
      formats: { value: ['ebook'], hlc: 'now' },
    });
  });

  test('writes down going back to paper', () => {
    const inEbook: EntryState = { ...kept, formats: { value: ['ebook'], hlc: 'before' } };

    assert.deepEqual(reconcileEntry(entry, inEbook, { formats: ['paper'] }, now), {
      ...kept,
      formats: { value: ['paper'], hlc: 'now' },
    });
    assert.equal(reconcileEntry(entry, inEbook, { formats: ['ebook'] }, now), inEbook);
  });
});
