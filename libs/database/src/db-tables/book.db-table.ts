import { Generated } from 'kysely';

export interface BookTable {
  book: BookTuple;
}

export interface BookTuple {
  id: string;
  title: string;
  authors: string[];
  createdAt: Generated<Date>;
}
