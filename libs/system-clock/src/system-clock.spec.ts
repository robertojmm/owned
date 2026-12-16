import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SystemClock } from './system-clock';

test('SystemClock tells the current time', t => {
  t.mock.timers.enable({ apis: ['Date'], now: 1000 });
  const clock = new SystemClock();

  assert.equal(clock.now().getTime(), 1000);

  t.mock.timers.setTime(2000);

  assert.equal(clock.now().getTime(), 2000);
});
