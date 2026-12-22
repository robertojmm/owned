import assert from 'node:assert/strict';
import { test } from 'node:test';

import { timeAgo } from './time-ago';

const now = new Date('2026-12-22T10:00:00Z');

test('tells how long ago something happened, in the largest unit that fits', () => {
  assert.equal(timeAgo('2026-12-22T09:59:40Z', now, 'en'), 'this minute');
  assert.equal(timeAgo('2026-12-22T09:15:00Z', now, 'en'), '45 minutes ago');
  assert.equal(timeAgo('2026-12-22T07:00:00Z', now, 'en'), '3 hours ago');
  assert.equal(timeAgo('2026-12-21T09:00:00Z', now, 'es'), 'ayer');
  assert.equal(timeAgo('2026-11-01T09:00:00Z', now, 'en'), 'last month');
  assert.equal(timeAgo('2025-06-01T09:00:00Z', now, 'en'), 'last year');
});
