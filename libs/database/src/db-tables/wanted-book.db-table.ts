import { ColumnType, Generated } from 'kysely';

export interface WantedBookTable {
  wantedBook: WantedBookTuple;
}

export interface WantedBookTuple {
  id: string;
  userId: string;
  bookId: string | null;
  isbn: string | null;
  labelTitle: ColumnType<string | null, string | undefined>;
  labelCoverUrl: ColumnType<string | null, string | undefined>;
  createdAt: Generated<Date>;
}
