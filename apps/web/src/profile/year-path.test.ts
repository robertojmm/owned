import assert from 'node:assert/strict';
import { test } from 'node:test';

import { shownYear, yearPath } from './year-path';

test('shows the year going on, but the one just gone during January', () => {
  assert.equal(shownYear(new Date(2026, 11, 22)), 2026);
  assert.equal(shownYear(new Date(2026, 1, 1)), 2026);
  assert.equal(shownYear(new Date(2027, 0, 31)), 2026);
});

test('builds the address of a year in review', () => {
  assert.equal(yearPath('AnaReads', 2026), '/u/anareads/year/2026');
});
