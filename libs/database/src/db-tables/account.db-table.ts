import { ColumnType } from 'kysely';

import { Nullish } from '@owned/custom-types';

export interface AccountTable {
  account: AccountTuple;
}

export interface AccountTuple {
  id: string;
  accountId: string;
  providerId: string;
  userId: string;
  accessToken: Nullish<string>;
  refreshToken: Nullish<string>;
  idToken: Nullish<string>;
  accessTokenExpiresAt: Nullish<Date>;
  refreshTokenExpiresAt: Nullish<Date>;
  scope: Nullish<string>;
  password: string;

  createdAt: ColumnType<Date, Date, never>;
  updatedAt: ColumnType<Date, Date, Date>;
}
