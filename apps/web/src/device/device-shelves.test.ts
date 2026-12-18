import 'fake-indexeddb/auto';

import assert from 'node:assert/strict';
import { after, afterEach, beforeEach, describe, test } from 'node:test';
import { QueryClient } from '@tanstack/react-query';

import { shelfKey } from '../collection/shelf-key';
import type { ShelfBook } from '../collection/types';
import { DeviceDatabase } from './device-database';
import { DeviceShelves } from './device-shelves';

const dune: ShelfBook = {
  bookId: '1',
  title: 'Dune',
  authors: ['Frank Herbert'],
  isManual: false,
  addedAt: '2026-01-01T00:00:00.000Z',
  entries: [{ id: 'a', isbn: '9788466356961' }],
};

describe('Shelves kept on the device', { timeout: 10_000 }, () => {
  const database = new DeviceDatabase();
  const clients: QueryClient[] = [];
  let online: QueryClient;
  let device: DeviceShelves;

  const newClient = () => {
    const client = new QueryClient();
    clients.push(client);

    return client;
  };
  const reopen = async (userId: string) => {
    const client = newClient();
    await new DeviceShelves(database, client).restore(userId);

    return client.getQueryData(shelfKey(userId, 'owned'));
  };
  const saved = async (count: number) => {
    while ((await database.shelves.count()) !== count) {
      await new Promise(resolve => setTimeout(resolve, 5));
    }
  };

  beforeEach(async () => {
    await database.shelves.clear();
    online = newClient();
    device = new DeviceShelves(database, online);
    device.keepUpdated();
  });

  afterEach(() => {
    for (const client of clients.splice(0)) {
      client.clear();
    }
  });

  after(() => database.close());

  test('are there when the app is opened again, for their reader only', async () => {
    online.setQueryData(shelfKey('reader', 'owned'), [dune]);
    await saved(1);

    assert.deepEqual(await reopen('reader'), [dune]);
    assert.equal(await reopen('stranger'), undefined);
  });

  test('keep the date they were saved, so that they are asked for again', async () => {
    await database.shelves.put({ userId: 'reader', list: 'owned', books: [dune], savedAt: 1000 });
    await device.restore('reader');

    assert.equal(online.getQueryState(shelfKey('reader', 'owned'))?.dataUpdatedAt, 1000);
    assert.equal((await database.shelves.get(['reader', 'owned']))?.savedAt, 1000);
  });

  test('are deleted when their reader signs out', async () => {
    online.setQueryData(shelfKey('reader', 'owned'), [dune]);
    online.setQueryData(shelfKey('stranger', 'owned'), [dune]);
    await saved(2);

    await device.forget('reader');

    assert.equal(await reopen('reader'), undefined);
    assert.equal(online.getQueryData(shelfKey('reader', 'owned')), undefined);
    assert.deepEqual(await reopen('stranger'), [dune]);
  });
});
