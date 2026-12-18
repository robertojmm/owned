import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import * as fc from 'fast-check';

import { Uuid } from '@owned/domain-driven-design-domain';

import { anHlc } from '../test-support/arbitraries';
import { Hlc, MAX_COUNTER } from '../value-objects/hlc.value-object';
import { HybridClock } from './hybrid-clock';

const deviceId = Uuid.generate();

describe('HybridClock', () => {
  test('always moves forward, whatever the clock of the device does', async () => {
    const anEvent = fc.oneof(fc.record({ now: fc.nat() }), fc.record({ seen: anHlc }));

    await fc.assert(
      fc.property(fc.array(anEvent), events => {
        let now = 0;
        const clock = new HybridClock(deviceId, () => now);
        let latest = clock.tick();

        for (const event of events) {
          if ('seen' in event) {
            clock.observe(event.seen);
          } else {
            now = event.now;
          }
          const next = clock.tick();

          assert.ok(next.isAfter(latest));
          assert.ok(!('seen' in event) || next.isAfter(event.seen));
          latest = next;
        }
      }),
    );
  });

  test('follows the time of the device when it is ahead', () => {
    let now = 1_000;
    const clock = new HybridClock(deviceId, () => now);
    clock.tick();
    now = 2_000;

    assert.equal(clock.tick().time, 2_000);
  });

  test('goes on from the latest one after being restarted', () => {
    const latest = new Hlc({ time: 5_000, counter: 3, deviceId });

    assert.ok(new HybridClock(deviceId, () => 1_000, latest).tick().isAfter(latest));
  });

  test('moves to the next millisecond when its counter is used up', () => {
    const latest = new Hlc({ time: 5_000, counter: MAX_COUNTER, deviceId });
    const next = new HybridClock(deviceId, () => 1_000, latest).tick();

    assert.equal(next.time, 5_001);
    assert.equal(next.counter, 0);
  });
});
