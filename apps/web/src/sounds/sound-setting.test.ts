import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isAllowed } from './sound-setting';
import { SOUNDS } from './sounds';

test('plays the scanner sounds unless asked for silence, and the rest only when asked for all', () => {
  assert.equal(isAllowed('scanner', 'scanner'), true);
  assert.equal(isAllowed('all', 'scanner'), false);
  assert.equal(isAllowed('scanner', 'all'), true);
  assert.equal(isAllowed('all', 'all'), true);
  assert.equal(isAllowed('scanner', 'none'), false);
  assert.equal(isAllowed('all', 'none'), false);
});

test('keeps the scanner sounds apart from the rest', () => {
  const scanner = Object.entries(SOUNDS)
    .filter(([, sound]) => sound.tier === 'scanner')
    .map(([name]) => name);

  assert.deepEqual(scanner, ['read', 'owned', 'missing', 'edition', 'wished', 'listed', 'unread']);
});
