import { ColumnType, Generated } from 'kysely';

export interface BookTable {
  book: BookTuple;
}

export interface BookTuple {
  id: string;
  title: string;
  authors: string[];
  ownerId: ColumnType<string | null, string | undefined, never>;
  createdAt: Generated<Date>;
}
