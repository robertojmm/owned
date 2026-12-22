import { ColumnType } from 'kysely';

export interface RecoveryCodeTable {
  recoveryCode: RecoveryCodeTuple;
}

export interface RecoveryCodeTuple {
  userId: string;
  codeHash: string;
  createdAt: ColumnType<Date, Date | undefined, Date>;
}
