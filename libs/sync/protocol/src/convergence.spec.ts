import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import * as fc from 'fast-check';

import { BookReference, createEntryKey } from '@owned/collection-domain';

import type { Operation } from './operations/operation';
import { aList, aReference, aType, REFERENCES } from './test-support/arbitraries';
import { SimulatedDevice, SimulatedServer } from './test-support/simulation';

const DEVICES = 3;
const SKEW_IN_MS = 100_000;
const PAPERBACK = { isbn: '9788466356961' };
const [IDENTIFIED] = REFERENCES;

const aDevice = fc.nat(DEVICES - 1);
const anAction = fc.oneof(
  fc.record({
    action: fc.constant('change' as const),
    device: aDevice,
    type: aType,
    list: aList,
    reference: aReference,
    isRefused: fc.boolean(),
  }),
  fc.record({
    action: fc.constant('push' as const),
    device: aDevice,
    isAnswerLost: fc.boolean(),
  }),
  fc.record({ action: fc.constant('pull' as const), device: aDevice }),
  fc.record({ action: fc.constant('identify' as const) }),
  fc.record({ action: fc.constant('wait' as const), time: fc.nat(SKEW_IN_MS) }),
);

function simulate({
  skews = [0, 0, 0],
  isAllowed = () => true,
}: {
  skews?: number[];
  isAllowed?: (operation: Operation) => boolean;
} = {}) {
  const time = { now: 1_000_000 };
  const server = new SimulatedServer(() => time.now, isAllowed);
  const devices = skews.map(
    (skew, index) => new SimulatedDevice(`device-${index}`, () => time.now + skew),
  );
  const synchronise = () => {
    for (const device of devices) {
      while (device.pending.length > 0) {
        device.push(server);
      }
    }
    for (const device of devices) {
      device.pull(server);
    }
  };

  return { time, server, devices, synchronise };
}

const isKept = (device: SimulatedDevice, list: Operation['list'] = 'owned') =>
  device.entries.get(createEntryKey(list, BookReference.fromPrimitives(PAPERBACK)))?.isKept.value ??
  false;

describe('Synchronising several devices', () => {
  test('always ends with the same entries everywhere, and the latest decision on each', async () => {
    const skews = fc.array(fc.integer({ min: -SKEW_IN_MS, max: SKEW_IN_MS }), {
      minLength: DEVICES,
      maxLength: DEVICES,
    });

    await fc.assert(
      fc.property(skews, fc.array(anAction, { maxLength: 60 }), (skews, actions) => {
        const refused = new Set<string>();
        const isAllowed = ({ id }: Operation) => !refused.has(id);
        const { time, server, devices, synchronise } = simulate({ skews, isAllowed });

        for (const step of actions) {
          switch (step.action) {
            case 'change': {
              const id = devices[step.device].change(step.type, step.list, step.reference);

              if (step.isRefused) {
                refused.add(id);
              }
              break;
            }
            case 'push':
              devices[step.device].push(server, step.isAnswerLost);
              break;
            case 'pull':
              devices[step.device].pull(server);
              break;
            case 'identify':
              server.identify(
                createEntryKey('owned', BookReference.fromPrimitives(PAPERBACK)),
                IDENTIFIED.bookId ?? '',
              );
              break;
            case 'wait':
              time.now += step.time;
          }
        }
        synchronise();

        for (const device of devices) {
          assert.deepEqual(sorted(device.entries), sorted(server.entries));
        }
        for (const entry of server.entries.values()) {
          const decisions = server.accepted.filter(({ key }) => key === entry.key);
          const [latest] = decisions.map(({ isKept }) => isKept).sort(byLatest);

          assert.deepEqual(entry.isKept, latest);
        }
      }),
      { numRuns: 1_000 },
    );
  });

  test('a decision made after seeing another one wins, even with a slow clock', () => {
    const { server, devices, synchronise } = simulate({ skews: [0, -SKEW_IN_MS] });
    const [phone, tablet] = devices;

    phone.change('add', 'owned', PAPERBACK);
    synchronise();
    tablet.change('remove', 'owned', PAPERBACK);
    synchronise();

    assert.equal(isKept(phone), false);
    assert.equal(server.entries.size, 1);
  });

  test('a removal made offline reaches a book identified meanwhile', () => {
    const { time, server, devices, synchronise } = simulate();
    const [phone, tablet] = devices;

    phone.change('add', 'owned', PAPERBACK);
    synchronise();
    phone.change('remove', 'owned', PAPERBACK);
    time.now += 1_000;
    server.identify(
      createEntryKey('owned', BookReference.fromPrimitives(PAPERBACK)),
      IDENTIFIED.bookId ?? '',
    );
    synchronise();

    assert.equal(isKept(phone), false);
    assert.equal(isKept(tablet), false);
  });

  test('a phone that comes back days later does not undo newer changes', () => {
    const { time, devices, synchronise } = simulate();
    const [phone, tablet] = devices;

    phone.change('add', 'owned', PAPERBACK);
    synchronise();
    phone.change('remove', 'owned', PAPERBACK);
    time.now += 86_400_000;
    tablet.change('add', 'owned', PAPERBACK);
    synchronise();

    assert.equal(isKept(phone), true);
  });

  test('a lost answer does not repeat a change', () => {
    const { server, devices, synchronise } = simulate();
    const [phone] = devices;

    phone.change('add', 'owned', PAPERBACK);
    phone.push(server, true);
    assert.equal(phone.pending.length, 1);
    synchronise();

    assert.equal(phone.pending.length, 0);
    assert.equal(server.accepted.length, 1);
  });

  test('a rejected change disappears, and the others stay', () => {
    const { devices, synchronise } = simulate({ isAllowed: ({ list }) => list === 'owned' });
    const [phone] = devices;

    phone.change('add', 'owned', PAPERBACK);
    phone.change('add', 'wanted', PAPERBACK);
    assert.equal(isKept(phone, 'wanted'), true);
    synchronise();

    assert.equal(isKept(phone, 'wanted'), false);
    assert.equal(isKept(phone), true);
  });
});

function sorted(entries: ReadonlyMap<string, unknown>) {
  return [...entries].sort(([one], [other]) => one.localeCompare(other));
}

function byLatest(one: { hlc: string }, other: { hlc: string }): number {
  return one.hlc > other.hlc ? -1 : 1;
}
