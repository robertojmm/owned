import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';

import { MIGRATIONS } from './index';

test('every migration is listed', () => {
  const files = readdirSync(__dirname)
    .filter(file => /^\d+_.+\.ts$/.test(file))
    .map(file => file.replace('.ts', ''));

  assert.deepEqual(Object.keys(MIGRATIONS).sort(), files.sort());
});
