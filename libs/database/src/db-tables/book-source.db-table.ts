import { Generated } from 'kysely';

export interface BookSourceTable {
  bookSource: BookSourceTuple;
}

export interface BookSourceTuple {
  provider: string;
  providerBookId: string;
  bookId: string;
  createdAt: Generated<Date>;
}
