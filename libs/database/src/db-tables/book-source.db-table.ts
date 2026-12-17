import { ColumnType, Generated } from 'kysely';

export interface BookSourceTable {
  bookSource: BookSourceTuple;
}

export interface BookSourceTuple {
  provider: string;
  providerBookId: string;
  bookId: string;
  editionsFetchedAt: ColumnType<Date | null, Date | undefined, Date>;
  createdAt: Generated<Date>;
}
