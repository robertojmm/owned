import { ColumnType, Generated } from 'kysely';

export interface SyncTables {
  syncState: SyncStateTuple;
  syncEntry: SyncEntryTuple;
  processedOperation: ProcessedOperationTuple;
}

export interface SyncStateTuple {
  userId: string;
  seq: number;
  hlc: string | null;
}

export interface SyncEntryTuple {
  userId: string;
  key: string;
  seq: number;
  state: ColumnType<object, string, string>;
}

export interface ProcessedOperationTuple {
  userId: string;
  operationId: string;
  status: string;
  reason: string | null;
  processedAt: Generated<Date>;
}
