import assert from 'node:assert/strict';
import { test } from 'node:test';

import { goalPace } from './goal-pace';

test('compares the books finished with those due by today', () => {
  const july = new Date(2026, 6, 2, 12);

  assert.deepEqual(goalPace(24, 12, 2026, july), { kind: 'onPace' });
  assert.deepEqual(goalPace(24, 15, 2026, july), { kind: 'ahead', count: 3 });
  assert.deepEqual(goalPace(24, 10, 2026, july), { kind: 'behind', count: 2 });
  assert.deepEqual(goalPace(12, 0, 2026, new Date(2026, 0, 1, 9)), { kind: 'onPace' });
});

test('a goal reached stays met, and one past tells what was left', () => {
  assert.deepEqual(goalPace(10, 10, 2026, new Date(2026, 2, 1)), { kind: 'met' });
  assert.deepEqual(goalPace(10, 12, 2025, new Date(2026, 2, 1)), { kind: 'met' });
  assert.deepEqual(goalPace(10, 7, 2025, new Date(2026, 2, 1)), { kind: 'missed', left: 3 });
});

test('the goal of next year has not started yet', () => {
  assert.deepEqual(goalPace(30, 0, 2027, new Date(2026, 11, 23)), { kind: 'notStarted' });
});
