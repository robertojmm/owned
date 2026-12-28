import { ColumnType, Generated } from 'kysely';

export interface OwnedBookTable {
  ownedBook: OwnedBookTuple;
}

export interface OwnedBookTuple {
  id: string;
  userId: string;
  bookId: string | null;
  isbn: string | null;
  labelTitle: ColumnType<string | null, string | undefined>;
  labelCoverUrl: ColumnType<string | null, string | undefined>;
  formats: ColumnType<string[], string[] | undefined, string[]>;
  createdAt: Generated<Date>;
}
