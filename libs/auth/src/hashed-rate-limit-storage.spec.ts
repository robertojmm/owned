import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { InMemoryTemporaryStore } from '@owned/temporary-store';

import { HashedRateLimitStorage } from './hashed-rate-limit-storage';

const RULE = { window: 60, max: 2 };

describe('HashedRateLimitStorage', () => {
  test('allows up to the maximum of requests', async () => {
    const storage = new HashedRateLimitStorage(new InMemoryTemporaryStore(), 'secret');

    assert.deepEqual(await storage.consume('1.2.3.4/sign-in', RULE), {
      allowed: true,
      retryAfter: null,
    });
    assert.deepEqual(await storage.consume('1.2.3.4/sign-in', RULE), {
      allowed: true,
      retryAfter: null,
    });
    assert.deepEqual(await storage.consume('1.2.3.4/sign-in', RULE), {
      allowed: false,
      retryAfter: 60,
    });
    assert.deepEqual(await storage.consume('5.6.7.8/sign-in', RULE), {
      allowed: true,
      retryAfter: null,
    });
  });

  test('does not store keys in clear', async () => {
    const store = new InMemoryTemporaryStore();
    const storage = new HashedRateLimitStorage(store, 'secret');

    await storage.consume('1.2.3.4/sign-in', RULE);

    assert.equal(await store.get('rate-limit:1.2.3.4/sign-in'), undefined);
  });
});
