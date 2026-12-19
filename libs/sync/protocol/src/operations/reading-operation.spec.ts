import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { DomainException } from '@owned/domain-driven-design-domain';

import { isReadingChange, type ReadingChange, toReadingState } from './reading-operation';

const bookId = '11111111-1111-4111-8111-111111111111';
const readingId = '22222222-2222-4222-8222-222222222222';
const hlc = `000000000000001-00000-${bookId}`;
const stateOf = (change: ReadingChange) => toReadingState({ ...change, id: readingId, hlc });

describe('Reading operations', () => {
  test('tell each reading and the rating apart', () => {
    const reading = { id: readingId, isFinished: true, finishedOn: '2026-12-19' };

    assert.deepEqual(stateOf({ type: 'save-reading', bookId, reading }), {
      key: `reading:${bookId}:${readingId}`,
      bookId,
      value: { isFinished: true, finishedOn: '2026-12-19' },
      hlc,
    });
    assert.deepEqual(stateOf({ type: 'remove-reading', bookId, readingId }), {
      key: `reading:${bookId}:${readingId}`,
      bookId,
      value: null,
      hlc,
    });
    assert.equal(stateOf({ type: 'rate', bookId, rating: 4 }).value, 4);
    assert.deepEqual(stateOf({ type: 'unrate', bookId }), {
      key: `rating:${bookId}`,
      bookId,
      value: null,
      hlc,
    });
  });

  test('make sense', () => {
    for (const change of [
      { type: 'rate', bookId, rating: 6 },
      { type: 'rate', bookId: 'dune', rating: 5 },
      { type: 'remove-reading', bookId, readingId: 'first' },
      {
        type: 'save-reading',
        bookId,
        reading: { id: readingId, isFinished: false, finishedOn: '2026-12-19' },
      },
    ] satisfies ReadingChange[]) {
      assert.throws(() => stateOf(change), DomainException);
    }
  });

  test('are not those of the collection', () => {
    assert.ok(isReadingChange({ type: 'unrate' }));
    assert.ok(!isReadingChange({ type: 'add' }));
    assert.ok(!isReadingChange({ type: 'remove' }));
  });
});
