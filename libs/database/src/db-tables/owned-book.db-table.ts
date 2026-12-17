import { Generated } from 'kysely';

export interface OwnedBookTable {
  ownedBook: OwnedBookTuple;
}

export interface OwnedBookTuple {
  id: string;
  userId: string;
  bookId: string | null;
  isbn: string | null;
  createdAt: Generated<Date>;
}
