import { ColumnType } from 'kysely';

import { Nullish } from '@owned/custom-types';

export interface SessionTable {
  session: SessionTuple;
}

export interface SessionTuple {
  id: string;
  expiresAt: Date;
  token: string;
  createdAt: ColumnType<Date, Date | undefined, never>;
  updatedAt: Date;
  ipAddress: Nullish<string>;
  userAgent: Nullish<string>;
  userId: string;
  impersonatedBy: Nullish<string>;
}
