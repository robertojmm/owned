import assert from 'node:assert/strict';
import { test } from 'node:test';

import { finishOn, formatDay, toDay } from './days';

test('today is the day of the reader, not the one in Greenwich', () => {
  assert.equal(toDay(new Date(2026, 0, 2, 0, 5)), '2026-01-02');
  assert.equal(toDay(new Date(2026, 11, 31, 23, 55)), '2026-12-31');
});

test('a day reads the same in any time zone', () => {
  assert.match(formatDay('2026-12-01', 'en'), /Dec 1, 2026/);
});

test('finishing keeps the start, and never ends before it', () => {
  const reading = { id: '1', isFinished: false, startedOn: '2026-12-10' };

  assert.deepEqual(finishOn(reading, '2026-12-19'), {
    id: '1',
    isFinished: true,
    startedOn: '2026-12-10',
    finishedOn: '2026-12-19',
  });
  assert.equal(finishOn(reading, '2026-12-09').finishedOn, '2026-12-10');
});
