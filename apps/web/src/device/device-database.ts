import Dexie, { type Table } from 'dexie';

import type { ShelfBook, ShelfList } from '../collection/types';

export interface DeviceShelf {
  userId: string;
  list: ShelfList;
  books: ShelfBook[];
  savedAt: number;
}

export class DeviceDatabase extends Dexie {
  readonly shelves!: Table<DeviceShelf, [string, ShelfList]>;

  constructor() {
    super('owned');
    this.version(1).stores({ shelves: '[userId+list]' });
  }
}

export const deviceDatabase = new DeviceDatabase();
