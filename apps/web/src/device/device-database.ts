import Dexie, { type Table } from 'dexie';

import type { Operation, ReadingOperation } from '@owned/sync-protocol';

import type { BookDetails, ShelfBook, ShelfList } from '../collection/types';
import type { BookReadings } from '../reading/types';

export interface DeviceShelf {
  userId: string;
  list: ShelfList;
  books: ShelfBook[];
  savedAt: number;
}

export interface SavedReadings {
  userId: string;
  books: BookReadings[];
  savedAt: number;
}

export type ChangeStatus = 'pending' | 'accepted' | 'rejected';

interface ChangeProgress {
  userId: string;
  status: ChangeStatus;
  reason?: string;
  book?: BookDetails;
}

export type EntryDeviceChange = Operation & ChangeProgress;
export type ReadingDeviceChange = ReadingOperation & ChangeProgress;
export type DeviceChange = EntryDeviceChange | ReadingDeviceChange;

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
  readonly readings!: Table<SavedReadings, string>;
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
    this.version(3).stores({ readings: 'userId' });
  }
}

export const deviceDatabase = new DeviceDatabase();
