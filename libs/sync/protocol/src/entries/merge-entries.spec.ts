import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import * as fc from 'fast-check';

import { InvariantViolationException, Uuid } from '@owned/domain-driven-design-domain';

import { type Operation, toEntryState } from '../operations/operation';
import { anOperation } from '../test-support/arbitraries';
import { Hlc } from '../value-objects/hlc.value-object';
import { type EntryStates, mergeEntries } from './merge-entries';

const ISBN = '9788466356961';
const BOOK = '11111111-1111-4111-8111-111111111111';
const deviceId = Uuid.generate();

const at = (time: number) => new Hlc({ time, counter: 0, deviceId }).toPrimitives();
const merge = (operations: Operation[], entries: EntryStates = new Map()) =>
  mergeEntries(entries, operations.map(toEntryState));
const change = (time: number, changes: Partial<Operation> = {}): Operation => ({
  id: Uuid.generate().toPrimitives(),
  type: 'add',
  list: 'owned',
  isbn: ISBN,
  hlc: at(time),
  ...changes,
});
const only = (entries: EntryStates) => {
  assert.equal(entries.size, 1);

  return [...entries.values()][0];
};

describe('Merging entries', () => {
  test('gives the same result in any order, however many times they arrive', async () => {
    const deliveries = fc.array(anOperation, { maxLength: 12 }).chain(operations => {
      const all = [...operations, ...operations];

      return fc.record({
        operations: fc.constant(operations),
        received: fc.shuffledSubarray(all, { minLength: all.length }),
      });
    });

    await fc.assert(
      fc.property(deliveries, ({ operations, received }) => {
        assert.deepEqual(merge(received), merge(operations));
      }),
      { numRuns: 500 },
    );
  });

  test('gives the same result however they are grouped', async () => {
    const operations = fc.array(anOperation, { maxLength: 6 });

    await fc.assert(
      fc.property(operations, operations, operations, (one, two, three) => {
        const apart = mergeEntries(merge(one), merge([...two, ...three]).values());

        assert.deepEqual(apart, merge([...one, ...two, ...three]));
      }),
      { numRuns: 500 },
    );
  });

  test('keeps the latest decision, also when it arrives first', () => {
    const entries = merge([change(2, { type: 'remove' }), change(1)]);

    assert.equal(only(entries).isKept.value, false);
    assert.equal(only(merge([change(3)], entries)).isKept.value, true);
  });

  test('removes a book that was identified meanwhile', () => {
    const identified = change(2, { bookId: BOOK });
    const removed = change(3, { type: 'remove' });

    const entry = only(merge([change(1), identified, removed]));

    assert.equal(entry.isKept.value, false);
    assert.equal(entry.bookId?.value, BOOK);
  });

  test('does not forget the book nor its label when a later change lacks them', () => {
    const entry = only(merge([change(1, { bookId: BOOK, label: { title: 'Dune' } }), change(2)]));

    assert.equal(entry.bookId?.value, BOOK);
    assert.deepEqual(entry.label?.value, { title: 'Dune' });
  });

  test('tells apart both lists, and a book from its editions', () => {
    const entries = merge([
      change(1),
      change(1, { list: 'wanted' }),
      change(1, { isbn: undefined, bookId: BOOK }),
    ]);

    assert.deepEqual(
      [...entries.keys()],
      [`owned:isbn:${ISBN}`, `wanted:isbn:${ISBN}`, `owned:book:${BOOK}`],
    );
  });

  test('takes every way of writing an ISBN as the same one', () => {
    assert.deepEqual(
      [...merge([change(1), change(2, { isbn: '978-84-663-5696-1' })]).keys()],
      [`owned:isbn:${ISBN}`],
    );
  });

  test('does not change the entries it is given', () => {
    const entries = merge([change(1)]);
    const before = structuredClone(entries);
    merge([change(2, { type: 'remove' })], entries);

    assert.deepEqual(entries, before);
  });

  test('rejects an operation without a book', () => {
    assert.throws(() => merge([change(1, { isbn: undefined })]), InvariantViolationException);
  });

  test('keeps the latest formats, and not when a later change lacks them', () => {
    const entry = only(
      merge([
        change(3, { formats: ['paper', 'ebook'] }),
        change(1, { formats: ['ebook'] }),
        change(4),
      ]),
    );

    assert.deepEqual(entry.formats?.value, ['paper', 'ebook']);
  });

  test('rejects formats it does not know, or none', () => {
    assert.throws(
      () => merge([change(1, { formats: ['audiobook'] })]),
      InvariantViolationException,
    );
    assert.throws(() => merge([change(1, { formats: [] })]), InvariantViolationException);
  });

  test('keeps no formats for wishes', () => {
    assert.equal(
      only(merge([change(1, { list: 'wanted', formats: ['ebook'] })])).formats,
      undefined,
    );
  });
});
