import 'fake-indexeddb/auto';

import assert from 'node:assert/strict';
import { after, beforeEach, describe, test } from 'node:test';

import { Uuid } from '@owned/domain-driven-design-domain';
import { type EntryState, Hlc, type Operation, toEntryState } from '@owned/sync-protocol';

import { ApiError } from '../api/client';
import type { NewChange } from '../collection/types';
import { DeviceChanges, type PushResult } from './device-changes';
import { DeviceDatabase } from './device-database';
import { Synchroniser } from './synchroniser';

const PAPERBACK = '9788466356961';
const OLD_PAPERBACK = '9788497596671';
const HOUR = 3_600_000;
const reader = 'reader';
const add = (isbn: string): NewChange => ({ type: 'add', list: 'owned', isbn });
const remove = (isbn: string): NewChange => ({ type: 'remove', list: 'owned', isbn });

class FakeServer {
  now = 1_800_000_000_000;
  isDown = false;
  isAnswerLost = false;
  received: Operation[][] = [];
  entries: EntryState[] = [];
  reject: (operation: Operation) => string | undefined = () => undefined;
  beforeAnswer = async () => {};

  async push(operations: Operation[]) {
    this.check();
    this.received.push(operations);

    const results = operations.map(({ id, ...operation }): PushResult => {
      const reason = Hlc.fromString(operation.hlc).isAheadOf(this.now, 300_000)
        ? 'clock-ahead'
        : this.reject({ id, ...operation });

      if (!reason) {
        this.entries.push(toEntryState({ id, ...operation }));
      }

      return reason ? { id, status: 'rejected', reason } : { id, status: 'accepted' };
    });
    await this.beforeAnswer();

    if (this.isAnswerLost) {
      throw new TypeError('Failed to fetch');
    }

    return { results, serverTime: this.now };
  }

  async pull(since: number) {
    this.check();
    const entries = this.entries.slice(since, since + 2);
    const cursor = since + entries.length;

    return { entries, cursor, hasMore: cursor < this.entries.length };
  }

  private check() {
    if (this.isDown) {
      throw new TypeError('Failed to fetch');
    }
  }
}

describe('Synchronising a device', { timeout: 20_000 }, () => {
  const database = new DeviceDatabase();
  let server: FakeServer;
  let deviceTime: number;
  let changes: DeviceChanges;
  let synchroniser: Synchroniser;
  let refreshCount: number;
  let isRefreshFailing: boolean;

  const newTab = () =>
    new Synchroniser(
      new DeviceChanges(database, () => deviceTime),
      server,
      async () => {
        if (isRefreshFailing) {
          throw new TypeError('Failed to fetch');
        }
        refreshCount += 1;
      },
      (_name, work) => work(),
    );
  const statuses = async () => (await changes.findAll(reader)).map(({ status }) => status);

  beforeEach(async () => {
    await database.changes.clear();
    await database.states.clear();
    server = new FakeServer();
    deviceTime = server.now;
    refreshCount = 0;
    isRefreshFailing = false;
    changes = new DeviceChanges(database, () => deviceTime);
    synchroniser = newTab();
  });

  after(() => database.close());

  test('keeps the changes made without a connection, and sends them later in order', async () => {
    server.isDown = true;
    await changes.add(reader, [add(PAPERBACK)]);
    await changes.add(reader, [remove(PAPERBACK), add(OLD_PAPERBACK)]);
    await assert.rejects(synchroniser.synchronise(reader));
    assert.deepEqual(await statuses(), ['pending', 'pending', 'pending']);

    server.isDown = false;
    await synchroniser.synchronise(reader);

    assert.deepEqual(
      server.received[0].map(({ type, isbn }) => [type, isbn]),
      [
        ['add', PAPERBACK],
        ['remove', PAPERBACK],
        ['add', OLD_PAPERBACK],
      ],
    );
    assert.deepEqual(Object.keys(server.received[0][0]).sort(), [
      'bookId',
      'hlc',
      'id',
      'isbn',
      'label',
      'list',
      'type',
    ]);
    assert.deepEqual(await statuses(), []);
  });

  test('sends again, with the same id, a change whose answer was lost', async () => {
    await changes.add(reader, [add(PAPERBACK)]);
    server.isAnswerLost = true;
    await assert.rejects(synchroniser.synchronise(reader));
    server.isAnswerLost = false;
    await synchroniser.synchronise(reader);

    const [[first], [second]] = server.received;
    assert.deepEqual(first, second);
    assert.deepEqual(await statuses(), []);
  });

  test('an accepted change stays until the lists have been brought again', async () => {
    isRefreshFailing = true;
    await changes.add(reader, [add(PAPERBACK)]);
    await assert.rejects(synchroniser.synchronise(reader));
    assert.deepEqual(await statuses(), ['accepted']);

    isRefreshFailing = false;
    await synchroniser.synchronise(reader);
    assert.deepEqual(await statuses(), []);
    assert.equal(server.received.length, 1);
  });

  test('brings the lists only when something has changed', async () => {
    await synchroniser.synchronise(reader);
    assert.equal(refreshCount, 0);

    const elsewhere = new Hlc({ time: server.now, counter: 0, deviceId: Uuid.generate() });
    for (const isbn of [PAPERBACK, OLD_PAPERBACK, '9788491677161']) {
      server.entries.push(
        toEntryState({ id: '1', ...add(isbn), hlc: elsewhere.toPrimitives() } as Operation),
      );
    }
    await synchroniser.synchronise(reader);
    await synchroniser.synchronise(reader);

    assert.equal(refreshCount, 1);
    assert.equal(await changes.getCursor(reader), 3);
  });

  test('a change made after seeing another one is later, even with a slow clock', async () => {
    const seen = new Hlc({ time: server.now, counter: 4, deviceId: Uuid.generate() });
    server.entries.push(
      toEntryState({ id: '1', ...add(PAPERBACK), hlc: seen.toPrimitives() } as Operation),
    );
    deviceTime -= HOUR;
    await synchroniser.synchronise(reader);
    await changes.add(reader, [remove(PAPERBACK)]);

    assert.ok((await changes.findAll(reader))[0].hlc > seen.toPrimitives());
  });

  test('corrects a clock that is ahead without losing nor reordering the changes', async () => {
    deviceTime += 24 * HOUR;
    await changes.add(reader, [add(PAPERBACK), remove(PAPERBACK), add(OLD_PAPERBACK)]);
    const ids = (await changes.findAll(reader)).map(({ id }) => id);
    await synchroniser.synchronise(reader);

    assert.equal(server.received.length, 2);
    assert.deepEqual(
      server.received[1].map(({ id }) => id),
      ids,
    );
    assert.deepEqual(await statuses(), []);

    await changes.add(reader, [remove(OLD_PAPERBACK)]);
    await synchroniser.synchronise(reader);
    assert.equal(server.received.length, 3);
    assert.equal(server.entries.length, 4);
  });

  test('keeps a rejected change, with its reason, until it is acknowledged', async () => {
    server.reject = ({ isbn }) => (isbn === PAPERBACK ? 'already-owned' : undefined);
    await changes.add(reader, [add(PAPERBACK), add(OLD_PAPERBACK)]);
    await synchroniser.synchronise(reader);

    const [rejected, ...others] = await changes.findAll(reader);
    assert.deepEqual([rejected.status, rejected.reason], ['rejected', 'already-owned']);
    assert.deepEqual(others, []);

    await changes.forgetRejected(reader);
    assert.deepEqual(await statuses(), []);
  });

  test('a change the server cannot even read does not block the others', async () => {
    const push = server.push.bind(server);
    server.push = async operations => {
      if (operations.some(({ isbn }) => isbn === 'broken')) {
        throw new ApiError(400);
      }

      return push(operations);
    };
    await changes.add(reader, [add(PAPERBACK), add('broken'), add(OLD_PAPERBACK)]);
    await synchroniser.synchronise(reader);

    assert.deepEqual(
      (await changes.findAll(reader)).map(({ isbn, status }) => [isbn, status]),
      [['broken', 'rejected']],
    );
    assert.equal(server.entries.length, 2);
  });

  test('sends what is changed while it was sending', async () => {
    await changes.add(reader, [add(PAPERBACK)]);
    let again: Promise<void> | undefined;
    server.beforeAnswer = async () => {
      server.beforeAnswer = async () => {};
      await changes.add(reader, [remove(PAPERBACK)]);
      again = synchroniser.synchronise(reader);
    };
    await synchroniser.synchronise(reader);
    await again;

    assert.equal(server.entries.length, 2);
    assert.deepEqual(await statuses(), []);
  });

  test('a change made during a failed attempt is tried at once', async () => {
    await changes.add(reader, [add(PAPERBACK)]);
    server.beforeAnswer = async () => {
      server.beforeAnswer = async () => {};
      await changes.add(reader, [add(OLD_PAPERBACK)]);
      synchroniser.synchronise(reader);
      throw new TypeError('Failed to fetch');
    };
    await synchroniser.synchronise(reader);

    assert.deepEqual(await statuses(), []);
  });

  test('a change beaten by a later one leaves the queue, and the lists are brought again', async () => {
    server.push = async operations => ({
      results: operations.map(({ id }) => ({ id, status: 'superseded' })),
      serverTime: server.now,
    });
    await changes.add(reader, [add(PAPERBACK)]);
    await synchroniser.synchronise(reader);

    assert.deepEqual(await statuses(), []);
    assert.equal(refreshCount, 1);
  });

  test('two tabs never stamp two changes with the same time', async () => {
    const otherTab = new DeviceChanges(database, () => deviceTime);
    await Promise.all(
      Array.from({ length: 10 }, (_, index) =>
        (index % 2 ? changes : otherTab).add(reader, [add(PAPERBACK)]),
      ),
    );

    const stamps = (await changes.findAll(reader)).map(({ hlc }) => hlc);
    assert.equal(new Set(stamps).size, 10);
    assert.equal(new Set(stamps.map(hlc => hlc.slice(22))).size, 1);
  });

  test('sends many changes in several parts', async () => {
    await changes.add(
      reader,
      Array.from({ length: 250 }, () => add(PAPERBACK)),
    );
    await synchroniser.synchronise(reader);

    assert.deepEqual(
      server.received.map(({ length }) => length),
      [100, 100, 50],
    );
  });

  test('forgets everything of a reader who signs out, and nothing of the others', async () => {
    await changes.add(reader, [add(PAPERBACK)]);
    await changes.add('stranger', [add(PAPERBACK)]);
    await changes.forget(reader);

    assert.deepEqual(await statuses(), []);
    assert.equal((await changes.findAll('stranger')).length, 1);
    assert.equal(await database.states.get(reader), undefined);
  });
});
