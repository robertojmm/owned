import 'reflect-metadata';

import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import * as fc from 'fast-check';

import { BookReference, createEntryKey, type EntryList } from '@owned/collection-domain';
import { Uuid } from '@owned/domain-driven-design-domain';
import { UserId } from '@owned/shared-kernel';
import type { Operation } from '@owned/sync-protocol';

import {
  addBook,
  addUser,
  DUNE,
  FAHRENHEIT,
  FAHRENHEIT_POCKET,
  OLD_PAPERBACK,
  PAPERBACK,
  type SyncSetup,
  setUpSync,
  TestDevice,
  UNKNOWN_ISBN,
} from './test-support/sync-setup';
import { CLOCK_TOLERANCE_IN_MS } from './use-cases/push-operations.use-case';

const paperback = { bookId: DUNE, isbn: PAPERBACK };
const anyDune = { bookId: DUNE };

describe('Synchronising with the server', () => {
  let sync: SyncSetup;
  let reader: string;
  let phone: TestDevice;
  let tablet: TestDevice;

  const newDevice = (name: string, skew = 0) =>
    new TestDevice(sync, reader, Uuid.derive(Uuid.fromString(DUNE), name), skew);

  const storedKeys = async (userId = reader) => {
    const keys: string[] = [];

    for (const [table, list] of [
      ['ownedBook', 'owned'],
      ['wantedBook', 'wanted'],
    ] as const) {
      const rows = await sync.db
        .selectFrom(table)
        .select(['bookId', 'isbn'])
        .where('userId', '=', userId)
        .execute();
      keys.push(
        ...rows.map(({ bookId, isbn }) =>
          createEntryKey(list, BookReference.fromPrimitives({ bookId, isbn })),
        ),
      );
    }

    return keys.sort();
  };

  const startAgain = async () => {
    await sync.db.deleteFrom('user').execute();
    reader = Uuid.generate().toPrimitives();
    await addUser(sync.db, reader);
    sync.requested.length = 0;
    phone = newDevice('phone');
    tablet = newDevice('tablet');
  };

  before(async () => {
    sync = await setUpSync();
    await addBook(sync.db, DUNE, 'Dune', [PAPERBACK, OLD_PAPERBACK]);
    await addBook(sync.db, FAHRENHEIT, 'Fahrenheit 451', [FAHRENHEIT_POCKET]);
  });

  beforeEach(startAgain);

  after(() => sync?.db.destroy());

  test('takes a book added on a device to the others', async () => {
    phone.change('add', 'owned', paperback);
    assert.deepEqual(
      (await phone.push()).map(({ status }) => status),
      ['accepted'],
    );
    await tablet.pull();

    assert.deepEqual(tablet.kept, [`owned:isbn:${PAPERBACK}`]);
    assert.deepEqual(await storedKeys(), tablet.kept);
  });

  test('takes the formats changed on a device to the others, and back to paper', async () => {
    phone.change('add', 'owned', paperback);
    await phone.push();
    sync.time.now += 1_000;
    phone.change('add', 'owned', { ...paperback, formats: ['paper', 'ebook'] });
    assert.deepEqual(
      (await phone.push()).map(({ status }) => status),
      ['accepted'],
    );
    await tablet.pull();

    const key = `owned:isbn:${PAPERBACK}`;
    assert.deepEqual(tablet.entries.get(key)?.formats?.value, ['paper', 'ebook']);
    const stored = await sync.db.selectFrom('ownedBook').select('formats').execute();
    assert.deepEqual(stored, [{ formats: ['paper', 'ebook'] }]);

    sync.time.now += 1_000;
    await sync.addOwnedBook.execute({ userId: reader, ...paperback, formats: ['paper'] });
    await tablet.pull();

    assert.deepEqual(tablet.entries.get(key)?.formats?.value, ['paper']);
  });

  test('tells the devices what was changed from the web', async () => {
    await sync.addOwnedBook.execute({ userId: reader, ...paperback });
    await phone.pull();
    assert.deepEqual(phone.kept, [`owned:isbn:${PAPERBACK}`]);

    const [{ id }] = await sync.db.selectFrom('ownedBook').select('id').execute();
    sync.time.now += 1_000;
    await sync.collection.removeOwnedBook(UserId.fromString(reader), Uuid.fromString(id));
    await phone.pull();

    assert.deepEqual(phone.kept, []);
  });

  test('changes made on the web reach a device whose clock is ahead', async () => {
    const ahead = newDevice('ahead', CLOCK_TOLERANCE_IN_MS - 1);
    ahead.change('add', 'owned', paperback);
    await ahead.push();
    await ahead.pull();

    const [{ id }] = await sync.db.selectFrom('ownedBook').select('id').execute();
    await sync.collection.removeOwnedBook(UserId.fromString(reader), Uuid.fromString(id));
    await ahead.pull();

    assert.deepEqual(ahead.kept, []);
  });

  test('looks up the book of an ISBN scanned offline, or leaves it to be identified', async () => {
    phone.change('add', 'owned', { isbn: PAPERBACK });
    phone.change('add', 'owned', { isbn: UNKNOWN_ISBN });
    await phone.push();
    await phone.pull();

    assert.equal(phone.entries.get(`owned:isbn:${PAPERBACK}`)?.bookId?.value, DUNE);
    assert.equal(phone.entries.get(`owned:isbn:${UNKNOWN_ISBN}`)?.bookId, undefined);
    assert.deepEqual(sync.requested, [UNKNOWN_ISBN]);
  });

  test('identifying a book does not change its id', async () => {
    phone.change('add', 'owned', { isbn: UNKNOWN_ISBN });
    await phone.push();
    const findEntries = () => sync.db.selectFrom('ownedBook').select(['id', 'bookId']).execute();
    const [{ id }] = await findEntries();

    const book = Uuid.generate().toPrimitives();
    await addBook(sync.db, book, 'Found later', [UNKNOWN_ISBN]);
    const entry = await sync.addOwnedBook.execute({
      userId: reader,
      bookId: book,
      isbn: UNKNOWN_ISBN,
    });
    await phone.pull();

    assert.equal(entry.id, id);
    assert.deepEqual(await findEntries(), [{ id, bookId: book }]);
    assert.equal(phone.entries.get(`owned:isbn:${UNKNOWN_ISBN}`)?.bookId?.value, book);
    await sync.db.deleteFrom('ownedBook').execute();
    await sync.db.deleteFrom('edition').where('bookId', '=', book).execute();
    await sync.db.deleteFrom('book').where('id', '=', book).execute();
  });

  test('removes a book that was identified while the device was offline', async () => {
    phone.change('add', 'owned', { isbn: UNKNOWN_ISBN });
    await phone.push();
    phone.change('remove', 'owned', { isbn: UNKNOWN_ISBN });

    sync.time.now += 60_000;
    const book = Uuid.generate().toPrimitives();
    await addBook(sync.db, book, 'Found later', [UNKNOWN_ISBN]);
    await sync.addOwnedBook.execute({ userId: reader, bookId: book, isbn: UNKNOWN_ISBN });
    await tablet.pull();
    assert.equal(tablet.entries.get(`owned:isbn:${UNKNOWN_ISBN}`)?.bookId?.value, book);

    assert.deepEqual(
      (await phone.push()).map(({ status }) => status),
      ['accepted'],
    );
    await tablet.pull();

    assert.deepEqual(await storedKeys(), []);
    assert.deepEqual(tablet.kept, []);
    await sync.db.deleteFrom('edition').where('bookId', '=', book).execute();
    await sync.db.deleteFrom('book').where('id', '=', book).execute();
  });

  test('applies the rules of the collection: owning a book fulfils its wishes', async () => {
    phone.change('add', 'wanted', anyDune);
    await phone.push();
    await tablet.pull();
    sync.time.now += 1_000;
    tablet.change('add', 'owned', paperback);
    await tablet.push();
    await phone.pull();

    assert.deepEqual(phone.kept, [`owned:isbn:${PAPERBACK}`]);
    assert.deepEqual(await storedKeys(), phone.kept);
  });

  test('also fulfils a wish made later on another device', async () => {
    phone.change('add', 'owned', paperback);
    sync.time.now += 1_000;
    tablet.change('add', 'wanted', anyDune);
    await tablet.push();
    await tablet.pull();
    await phone.push();
    await phone.pull();
    await tablet.pull();

    assert.deepEqual(await storedKeys(), [`owned:isbn:${PAPERBACK}`]);
    assert.deepEqual(phone.kept, await storedKeys());
    assert.deepEqual(tablet.kept, await storedKeys());
  });

  test('rejects what the rules forbid, and says the same when asked again', async () => {
    phone.change('add', 'owned', paperback);
    await phone.push();
    tablet.change('add', 'wanted', anyDune);
    const expected = [{ status: 'rejected', reason: 'already-owned' }];

    for (const isAnswerLost of [true, false]) {
      const results = await tablet.push(isAnswerLost);
      assert.deepEqual(
        results.map(({ id, ...outcome }) => outcome),
        expected,
      );
    }
    assert.deepEqual(tablet.kept, []);
  });

  test('sending a change twice does not undo what happened in between', async () => {
    const added = phone.change('add', 'owned', paperback);
    await phone.push(true);
    await tablet.pull();
    tablet.change('remove', 'owned', paperback);
    await tablet.push();

    assert.deepEqual(await phone.push(), [{ id: added.id, status: 'accepted' }]);
    await phone.pull();
    assert.deepEqual(phone.kept, []);
    assert.deepEqual(await storedKeys(), []);
  });

  test('an old change does not undo a newer one', async () => {
    phone.change('remove', 'owned', paperback);
    sync.time.now += 1_000;
    tablet.change('add', 'owned', paperback);
    await tablet.push();

    assert.deepEqual(
      (await phone.push()).map(({ status }) => status),
      ['superseded'],
    );
    assert.deepEqual(await storedKeys(), [`owned:isbn:${PAPERBACK}`]);
  });

  test('does not trust a clock too far ahead, and accepts the change once corrected', async () => {
    const broken = newDevice('broken', CLOCK_TOLERANCE_IN_MS + 1);
    const { hlc, ...operation } = broken.change('add', 'owned', paperback);
    const push = async (operations: Operation[]) =>
      (await sync.push.execute({ userId: reader, operations })).results[0];

    assert.deepEqual(await push([{ ...operation, hlc }]), {
      id: operation.id,
      status: 'rejected',
      reason: 'clock-ahead',
    });

    const corrected = newDevice('broken').change('add', 'owned', paperback).hlc;
    assert.equal((await push([{ ...operation, hlc: corrected }])).status, 'accepted');
  });

  test('rejects what makes no sense without blocking the rest', async () => {
    phone.change('add', 'owned', { isbn: '9788466356960' });
    phone.change('add', 'owned', { bookId: Uuid.generate().toPrimitives() });
    phone.change('add', 'owned', {});
    phone.change('add', 'owned', paperback);

    assert.deepEqual(
      (await sync.push.execute({ userId: reader, operations: phone.pending })).results.map(
        ({ id, ...outcome }) => outcome,
      ),
      [
        { status: 'rejected', reason: 'invalid' },
        { status: 'rejected', reason: 'unknown-book' },
        { status: 'rejected', reason: 'invalid' },
        { status: 'accepted' },
      ],
    );
  });

  test('keeps each reader apart', async () => {
    const stranger = Uuid.generate().toPrimitives();
    await addUser(sync.db, stranger);
    phone.change('add', 'owned', paperback);
    await phone.push();

    const { entries, cursor } = await sync.pull.execute({ userId: stranger, since: 0 });
    assert.deepEqual([entries, cursor], [[], 0]);
    assert.deepEqual(await storedKeys(stranger), []);
  });

  test('gives long collections in several pages', async () => {
    for (const reference of [paperback, { isbn: OLD_PAPERBACK }, { isbn: UNKNOWN_ISBN }]) {
      phone.change('add', 'owned', reference);
    }
    phone.change('add', 'wanted', { bookId: FAHRENHEIT });
    await phone.push();

    const first = await sync.pull.execute({ userId: reader, since: 0 });
    assert.deepEqual([first.entries.length, first.hasMore], [3, true]);
    const second = await sync.pull.execute({ userId: reader, since: first.cursor });
    assert.deepEqual([second.entries.length, second.hasMore], [1, false]);
  });

  test('always ends with the same books on the server and on every device', async () => {
    const aDevice = fc.nat(2);
    const anAction = fc.oneof(
      {
        weight: 4,
        arbitrary: fc.record({
          action: fc.constant('change' as const),
          device: aDevice,
          type: fc.constantFrom<Operation['type']>('add', 'add', 'remove'),
          list: fc.constantFrom<EntryList>('owned', 'wanted'),
          reference: fc.constantFrom(
            paperback,
            { isbn: PAPERBACK },
            { isbn: OLD_PAPERBACK },
            anyDune,
            { isbn: UNKNOWN_ISBN },
            { bookId: FAHRENHEIT, isbn: FAHRENHEIT_POCKET },
          ),
        }),
      },
      {
        weight: 3,
        arbitrary: fc.record({
          action: fc.constant('push' as const),
          device: aDevice,
          isAnswerLost: fc.boolean(),
        }),
      },
      {
        weight: 2,
        arbitrary: fc.record({ action: fc.constant('pull' as const), device: aDevice }),
      },
      {
        weight: 1,
        arbitrary: fc.record({ action: fc.constant('wait' as const), time: fc.nat(100_000) }),
      },
    );
    const skews = fc.array(fc.integer({ min: -200_000, max: 200_000 }), {
      minLength: 3,
      maxLength: 3,
    });

    await fc.assert(
      fc.property(skews, fc.array(anAction, { maxLength: 30 }), async (skews, actions) => {
        await startAgain();
        const devices = skews.map((skew, index) => newDevice(`device-${index}`, skew));

        for (const step of actions) {
          switch (step.action) {
            case 'change':
              devices[step.device].change(step.type, step.list, step.reference);
              break;
            case 'push':
              await devices[step.device].push(step.isAnswerLost);
              break;
            case 'pull':
              await devices[step.device].pull();
              break;
            case 'wait':
              sync.time.now += step.time;
          }
        }
        for (const device of devices) {
          await device.push();
        }

        const stored = await storedKeys();

        for (const device of devices) {
          await device.pull();
          assert.deepEqual(device.kept, stored);
        }
        assert.deepEqual(sorted(devices[0].entries), sorted(devices[1].entries));
        assert.deepEqual(sorted(devices[0].entries), sorted(devices[2].entries));
      }),
      { numRuns: 60 },
    );
  });
});

function sorted(entries: ReadonlyMap<string, unknown>) {
  return [...entries].sort(([one], [other]) => one.localeCompare(other));
}
