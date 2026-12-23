import assert from 'node:assert/strict';
import { test } from 'node:test';

import { PushStepError, pushStep } from './push-step';

test('gives what the step gives', async () => {
  assert.equal(await pushStep('server', async () => 'saved'), 'saved');
});

test('tells which step did not answer in time', async () => {
  await assert.rejects(
    pushStep('subscribe', () => new Promise(() => {}), 10),
    (error: unknown) =>
      error instanceof PushStepError && error.step === 'subscribe' && error.reason === 'timeout',
  );
});

test('tells which step failed and why', async () => {
  await assert.rejects(
    pushStep('worker', async () => {
      throw new DOMException('no worker', 'AbortError');
    }),
    (error: unknown) =>
      error instanceof PushStepError && error.step === 'worker' && error.reason === 'AbortError',
  );
});
