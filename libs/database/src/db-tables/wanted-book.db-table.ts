import { Generated } from 'kysely';

export interface WantedBookTable {
  wantedBook: WantedBookTuple;
}

export interface WantedBookTuple {
  id: string;
  userId: string;
  bookId: string | null;
  isbn: string | null;
  createdAt: Generated<Date>;
}
