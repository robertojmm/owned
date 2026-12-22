import assert from 'node:assert/strict';
import { test } from 'node:test';

import { hoursLeft } from './demo-time';

const now = new Date('2026-12-22T10:00:00Z');

test('tells the hours a demo has left, rounding up', () => {
  assert.equal(hoursLeft('2026-12-22T10:00:00Z', now), 24);
  assert.equal(hoursLeft('2026-12-21T10:30:00Z', now), 1);
  assert.equal(hoursLeft('2026-12-21T20:15:00Z', now), 11);
});

test('never says less than an hour, nor more than a day', () => {
  assert.equal(hoursLeft('2026-12-20T10:00:00Z', now), 1);
  assert.equal(hoursLeft('2026-12-23T10:00:00Z', now), 24);
  assert.equal(hoursLeft(undefined, now), 24);
});
