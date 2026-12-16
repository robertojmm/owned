import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { InMemoryTemporaryStore } from '@owned/temporary-store';

import { SignUpLimiter } from './sign-up-limiter';

const HOUR = 60 * 60 * 1000;

function createLimiter() {
  const clock = { now: 0 };
  const store = new InMemoryTemporaryStore();
  const limiter = new SignUpLimiter(store, 'secret', () => clock.now);

  return { clock, store, limiter };
}

async function signUpTimes(limiter: SignUpLimiter, ip: string, times: number) {
  for (let index = 0; index < times; index++) {
    await limiter.recordSignUp(ip);
  }
}

describe('SignUpLimiter', () => {
  test('allows five sign-ups a day from the same IP', async () => {
    const { limiter } = createLimiter();

    await signUpTimes(limiter, '1.2.3.4', 4);
    assert.equal(await limiter.canSignUp('1.2.3.4'), true);

    await limiter.recordSignUp('1.2.3.4');
    assert.equal(await limiter.canSignUp('1.2.3.4'), false);
  });

  test('counts each IP on its own', async () => {
    const { limiter } = createLimiter();

    await signUpTimes(limiter, '1.2.3.4', 5);

    assert.equal(await limiter.canSignUp('5.6.7.8'), true);
  });

  test('forgets sign-ups older than a day', async () => {
    const { clock, limiter } = createLimiter();

    await limiter.recordSignUp('1.2.3.4');
    clock.now = 2 * HOUR;
    await signUpTimes(limiter, '1.2.3.4', 4);
    assert.equal(await limiter.canSignUp('1.2.3.4'), false);

    clock.now = 24 * HOUR + 1;
    assert.equal(await limiter.canSignUp('1.2.3.4'), true);
  });

  test('does not limit requests without an IP', async () => {
    const { limiter } = createLimiter();

    await signUpTimes(limiter, '', 10);

    assert.equal(await limiter.canSignUp(undefined), true);
  });

  test('does not store IPs in clear', async () => {
    const { store, limiter } = createLimiter();

    await limiter.recordSignUp('1.2.3.4');

    assert.equal(await store.get('sign-ups:1.2.3.4'), undefined);
  });
});
