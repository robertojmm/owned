import 'reflect-metadata';

import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import * as fc from 'fast-check';

import { Uuid } from '@owned/domain-driven-design-domain';
import { UserId } from '@owned/shared-kernel';
import {
  Hlc,
  HybridClock,
  type ReadingChange,
  type ReadingOperation,
  type ReadingState,
} from '@owned/sync-protocol';

import { addBook, addUser, DUNE, type SyncSetup, setUpSync } from './test-support/sync-setup';

const FIRST = '33333333-3333-4333-8333-333333333333';
const SECOND = '44444444-4444-4444-8444-444444444444';

const start = (id = FIRST, startedOn?: string): ReadingChange => ({
  type: 'save-reading',
  bookId: DUNE,
  reading: { id, isFinished: false, startedOn },
});
const finish = (id = FIRST, finishedOn?: string): ReadingChange => ({
  type: 'save-reading',
  bookId: DUNE,
  reading: { id, isFinished: true, finishedOn },
});
const forget = (readingId = FIRST): ReadingChange => ({
  type: 'remove-reading',
  bookId: DUNE,
  readingId,
});
const rate = (rating: number): ReadingChange => ({ type: 'rate', bookId: DUNE, rating });
const unrate: ReadingChange = { type: 'unrate', bookId: DUNE };

describe('Synchronising readings', () => {
  let sync: SyncSetup;
  let reader: string;
  let phone: Device;
  let tablet: Device;

  class Device {
    readonly states = new Map<string, ReadingState>();
    private cursor = 0;
    private readonly clock: HybridClock;

    constructor(name: string) {
      const id = Uuid.derive(Uuid.fromString(DUNE), name);
      this.clock = new HybridClock(id, () => sync.time.now);
    }

    decide(change: ReadingChange): ReadingOperation {
      return {
        ...change,
        id: Uuid.generate().toPrimitives(),
        hlc: this.clock.tick().toPrimitives(),
      };
    }

    async push(...operations: ReadingOperation[]): Promise<string[]> {
      const { results } = await sync.push.execute({ userId: reader, operations });

      return results.map(result => (result.status === 'rejected' ? result.reason : result.status));
    }

    send(...changes: ReadingChange[]): Promise<string[]> {
      return this.push(...changes.map(change => this.decide(change)));
    }

    async pull(): Promise<void> {
      let hasMore = true;

      while (hasMore) {
        const page = await sync.pull.execute({ userId: reader, since: this.cursor });

        for (const state of page.readings) {
          this.clock.observe(Hlc.fromString(state.hlc));
          this.states.set(state.key, state);
        }
        ({ cursor: this.cursor, hasMore } = page);
      }
    }

    get values() {
      return Object.fromEntries(
        [...this.states.values()]
          .filter(({ value }) => value !== null)
          .map(({ key, value }) => [key.replace(DUNE, 'dune'), value]),
      );
    }
  }

  const stored = async () => {
    const [history] = await sync.readings.findOfOwnedBooks(UserId.fromString(reader));

    return {
      readings:
        history?.readings.map(({ id, isFinished }) => [id.toPrimitives(), isFinished]) ?? [],
      rating: history?.rating?.toPrimitives(),
    };
  };

  const startAgain = async () => {
    await sync.db.deleteFrom('user').execute();
    reader = Uuid.generate().toPrimitives();
    await addUser(sync.db, reader);
    await sync.addOwnedBook.execute({ userId: reader, bookId: DUNE });
    phone = new Device('phone');
    tablet = new Device('tablet');
  };

  before(async () => {
    sync = await setUpSync();
    await addBook(sync.db, DUNE, 'Dune', []);
  });

  beforeEach(startAgain);

  after(() => sync?.db.destroy());

  test('takes readings and ratings from a device to the others', async () => {
    assert.deepEqual(await phone.send(start(), finish(FIRST, '1970-01-02'), rate(4)), [
      'accepted',
      'accepted',
      'accepted',
    ]);
    await tablet.pull();

    assert.deepEqual(tablet.values, {
      [`reading:dune:${FIRST}`]: { isFinished: true, finishedOn: '1970-01-02' },
      'rating:dune': 4,
    });
    assert.deepEqual(await stored(), { readings: [[FIRST, true]], rating: 4 });
  });

  test('tells the devices what was changed through the API', async () => {
    await sync.saveReading.execute({ userId: reader, bookId: DUNE, id: FIRST, isFinished: false });
    await phone.pull();

    assert.deepEqual(phone.values, { [`reading:dune:${FIRST}`]: { isFinished: false } });
  });

  test('keeps the readings added on two devices at once', async () => {
    const onPhone = phone.decide(finish(FIRST));
    const onTablet = tablet.decide(finish(SECOND));

    assert.deepEqual(await tablet.push(onTablet), ['accepted']);
    assert.deepEqual(await phone.push(onPhone), ['accepted']);
    assert.equal((await stored()).readings.length, 2);
  });

  test('an old change does not undo a newer one', async () => {
    const old = phone.decide(rate(1));
    sync.time.now += 1_000;

    await tablet.send(finish(), rate(5));
    assert.deepEqual(await phone.push(old), ['superseded']);
    assert.equal((await stored()).rating, 5);
  });

  test('sending a change twice counts once', async () => {
    const started = phone.decide(start());
    await phone.push(started);
    sync.time.now += 1_000;
    await tablet.pull();
    await tablet.send(forget());

    assert.deepEqual(await phone.push(started), ['accepted']);
    assert.deepEqual((await stored()).readings, []);
  });

  test('forgets the rating along with the last finished reading, on every device', async () => {
    await phone.send(finish(), rate(4), forget());
    await tablet.pull();

    assert.deepEqual(tablet.values, {});
    assert.deepEqual(await stored(), { readings: [], rating: undefined });
  });

  test('rejects what the rules forbid, saying why, without blocking the rest', async () => {
    assert.deepEqual(
      await phone.send(
        rate(4),
        start(FIRST),
        start(SECOND),
        start(FIRST, '2999-01-01'),
        rate(9),
        finish(FIRST),
        rate(3),
        unrate,
      ),
      [
        'not-read',
        'accepted',
        'already-reading',
        'invalid',
        'invalid',
        'accepted',
        'accepted',
        'accepted',
      ],
    );

    const [{ id }] = await sync.db.selectFrom('ownedBook').select('id').execute();
    await sync.collection.removeOwnedBook(UserId.fromString(reader), Uuid.fromString(id));
    assert.deepEqual(await phone.send(rate(2), finish(SECOND), forget(FIRST)), [
      'not-owned',
      'not-owned',
      'accepted',
    ]);
  });

  test('always ends with the same readings on the server and on every device', async () => {
    const aChange = fc.oneof(
      fc.constantFrom(FIRST, SECOND).map(id => start(id)),
      fc.constantFrom(FIRST, SECOND).map(id => finish(id)),
      fc.constantFrom(FIRST, SECOND).map(forget),
      fc.integer({ min: 1, max: 5 }).map(rate),
      fc.constant(unrate),
    );
    const aStep = fc.record({
      device: fc.nat(2),
      change: fc.option(aChange, { nil: undefined, freq: 3 }),
      elapsed: fc.nat(3),
    });

    await fc.assert(
      fc.asyncProperty(fc.array(aStep, { minLength: 4, maxLength: 14 }), async steps => {
        await startAgain();
        const devices = [phone, tablet, new Device('laptop')];
        const queues: ReadingOperation[][] = [[], [], []];
        const flush = async (index: number) => {
          const queue = queues[index].splice(0);

          if (queue.length > 0) {
            await devices[index].push(...queue);
          }
          await devices[index].pull();
        };

        for (const { device, change, elapsed } of steps) {
          sync.time.now += elapsed;

          if (change) {
            queues[device].push(devices[device].decide(change));
          } else {
            await flush(device);
          }
        }
        for (const index of [0, 1, 2, 0, 1]) {
          await flush(index);
        }

        const { readings, rating } = await stored();
        const expected = Object.fromEntries([
          ...readings.map(([id, isFinished]) => [`reading:dune:${id}`, { isFinished }]),
          ...(rating ? [['rating:dune', rating]] : []),
        ]);

        for (const { values } of devices) {
          assert.deepEqual(values, expected);
        }
      }),
      { numRuns: 60 },
    );
  });
});
