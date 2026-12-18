import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import * as fc from 'fast-check';

import { InvariantViolationException, Uuid } from '@owned/domain-driven-design-domain';

import { anHlc } from '../test-support/arbitraries';
import { Hlc } from './hlc.value-object';

const deviceId = Uuid.fromString('00000000-0000-4000-8000-000000000001');
const otherDeviceId = Uuid.fromString('00000000-0000-4000-8000-000000000002');

describe('Hlc', () => {
  test('is ordered by time, then by counter, then by device', () => {
    const first = new Hlc({ time: 9, counter: 9, deviceId: otherDeviceId });
    const second = new Hlc({ time: 10, counter: 2, deviceId: otherDeviceId });
    const third = new Hlc({ time: 10, counter: 10, deviceId });
    const fourth = new Hlc({ time: 10, counter: 10, deviceId: otherDeviceId });

    assert.ok(second.isAfter(first));
    assert.ok(third.isAfter(second));
    assert.ok(fourth.isAfter(third));
    assert.ok(!third.isAfter(fourth));
    assert.ok(!third.isAfter(third));
  });

  test('can be rebuilt from its string', async () => {
    await fc.assert(
      fc.property(anHlc, hlc => {
        assert.equal(Hlc.fromString(hlc.toPrimitives()).toPrimitives(), hlc.toPrimitives());
      }),
    );
  });

  test('tells when it is too far in the future', () => {
    const hlc = new Hlc({ time: 1_500, counter: 0, deviceId });

    assert.ok(hlc.isAheadOf(1_000, 499));
    assert.ok(!hlc.isAheadOf(1_000, 500));
  });

  test('rejects what is not an HLC', () => {
    for (const text of ['', 'yesterday', '000000000000010-00002-phone', '10-2-x']) {
      assert.throws(() => Hlc.fromString(text), InvariantViolationException);
    }
    for (const props of [
      { time: -1, counter: 0 },
      { time: 1.5, counter: 0 },
      { time: 10 ** 15, counter: 0 },
      { time: 1, counter: -1 },
      { time: 1, counter: 100_000 },
    ]) {
      assert.throws(() => new Hlc({ ...props, deviceId }), InvariantViolationException);
    }
  });
});
