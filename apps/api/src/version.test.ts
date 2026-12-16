import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { VERSION } from './version.js';

test('the version agrees with the package.json', () => {
  const packageJson = JSON.parse(readFileSync(join(__dirname, '../package.json'), 'utf8'));

  assert.equal(VERSION, packageJson.version);
});
