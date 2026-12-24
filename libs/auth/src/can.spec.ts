import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { SessionUser } from './auth';
import { canInCatalog } from './can';

const withRole = (role?: string | null) => ({ role }) as SessionUser;

test('only an admin shares books with everybody', () => {
  assert.ok(canInCatalog(withRole('admin'), 'share'));
  assert.ok(canInCatalog(withRole('reader,admin'), 'share'));

  for (const role of ['reader', 'reviewer', 'manager', 'toString', '', null, undefined]) {
    assert.ok(!canInCatalog(withRole(role), 'share'), String(role));
  }
});

test('reviewers and admins curate the catalog', () => {
  assert.ok(canInCatalog(withRole('reviewer'), 'curate'));
  assert.ok(canInCatalog(withRole('admin'), 'curate'));

  for (const role of ['reader', 'demo', 'manager', '', null, undefined]) {
    assert.ok(!canInCatalog(withRole(role), 'curate'), String(role));
  }
});
