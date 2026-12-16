import { ColumnType } from 'kysely';

import { Nullish } from '@owned/custom-types';

export interface UserTable {
  user: UserTuple;
}

export interface UserTuple {
  id: string;
  name: string;
  email: string;
  username: Nullish<string>;
  displayUsername: Nullish<string>;
  emailVerified: boolean;
  image: Nullish<string>;
  role: string;
  banned: Nullish<boolean>;
  banReason: Nullish<string>;

  createdAt: ColumnType<Date, Date, never>;
  updatedAt: ColumnType<Date, Date, Date>;
}
