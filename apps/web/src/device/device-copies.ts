import type { QueryClient } from '@tanstack/react-query';

import { shelfKey } from '../collection/shelf-key';
import type { ShelfBook, ShelfList } from '../collection/types';
import { readingsKey } from '../reading/readings-key';
import type { BookReadings } from '../reading/types';
import { type CopyStorage, DeviceCopy } from './device-copy';
import type { DeviceDatabase } from './device-database';

export class DeviceCopies {
  private readonly copies: readonly Pick<
    DeviceCopy<unknown>,
    'restore' | 'keepUpdated' | 'forget'
  >[];

  constructor(database: DeviceDatabase, queryClient: QueryClient) {
    const shelfCopy = (list: ShelfList) =>
      new DeviceCopy(queryClient, userId => shelfKey(userId, list), keepShelf(database, list));

    this.copies = [
      shelfCopy('owned'),
      shelfCopy('wanted'),
      new DeviceCopy(queryClient, readingsKey, keepReadings(database)),
    ];
  }

  async restore(userId: string): Promise<void> {
    await Promise.all(this.copies.map(copy => copy.restore(userId)));
  }

  keepUpdated(): () => void {
    const stops = this.copies.map(copy => copy.keepUpdated());

    return () => {
      for (const stop of stops) {
        stop();
      }
    };
  }

  async forget(userId: string): Promise<void> {
    await Promise.all(this.copies.map(copy => copy.forget(userId)));
  }
}

function keepShelf({ shelves }: DeviceDatabase, list: ShelfList): CopyStorage<ShelfBook[]> {
  return {
    find: async userId => {
      const shelf = await shelves.get([userId, list]);

      return shelf && { data: shelf.books, savedAt: shelf.savedAt };
    },
    save: (userId, books, savedAt) => shelves.put({ userId, list, books, savedAt }),
    delete: userId => shelves.delete([userId, list]),
  };
}

function keepReadings({ readings }: DeviceDatabase): CopyStorage<BookReadings[]> {
  return {
    find: async userId => {
      const saved = await readings.get(userId);

      return saved && { data: saved.books, savedAt: saved.savedAt };
    },
    save: (userId, books, savedAt) => readings.put({ userId, books, savedAt }),
    delete: userId => readings.delete(userId),
  };
}
