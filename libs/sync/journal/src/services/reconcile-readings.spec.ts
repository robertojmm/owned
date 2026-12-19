import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { ReadingState } from '@owned/sync-protocol';

import { reconcileReadings } from './reconcile-readings';

const byKey = (states: ReadingState[]) => new Map(states.map(state => [state.key, state]));

test('stamps only what has changed', () => {
  const same = {
    key: 'reading:dune:1',
    bookId: 'dune',
    value: { finishedOn: '2026-12-19', isFinished: true },
    hlc: '1',
  };
  const changed = { key: 'rating:dune', bookId: 'dune', value: 4, hlc: '2' };
  const removed = {
    key: 'reading:dune:2',
    bookId: 'dune',
    value: { isFinished: false },
    hlc: '3',
  };

  const [first, second, third, added] = reconcileReadings(
    'dune',
    byKey([same, changed, removed]),
    new Map<string, number | { isFinished: boolean; finishedOn?: string }>([
      [same.key, { isFinished: true, finishedOn: '2026-12-19' }],
      [changed.key, 5],
      ['reading:dune:3', { isFinished: false }],
    ]),
    previous => `after ${previous}`,
  );

  assert.equal(first, same);
  assert.deepEqual(second, { ...changed, value: 5, hlc: 'after 2' });
  assert.deepEqual(third, { ...removed, value: null, hlc: 'after 3' });
  assert.deepEqual(added.value, { isFinished: false });
});
