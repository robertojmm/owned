import Dexie, { type Table } from 'dexie';

import type { Operation } from '@owned/sync-protocol';

import type { BookDetails, ShelfBook, ShelfList } from '../collection/types';

export interface DeviceShelf {
  userId: string;
  list: ShelfList;
  books: ShelfBook[];
  savedAt: number;
}

export type ChangeStatus = 'pending' | 'accepted' | 'rejected';

export interface DeviceChange extends Operation {
  userId: string;
  status: ChangeStatus;
  reason?: string;
  book?: BookDetails;
}

export interface DeviceState {
  userId: string;
  deviceId: string;
  latestStamp?: string;
  latestSeen?: string;
  clockOffset: number;
  cursor: number;
}

export class DeviceDatabase extends Dexie {
  readonly shelves!: Table<DeviceShelf, [string, ShelfList]>;
  readonly changes!: Table<DeviceChange, string>;
  readonly states!: Table<DeviceState, string>;

  constructor() {
    super('owned');
    this.version(1).stores({ shelves: '[userId+list]' });
    this.version(2).stores({
      shelves: '[userId+list]',
      changes: 'id, userId',
      states: 'userId',
    });
  }
}

export const deviceDatabase = new DeviceDatabase();
