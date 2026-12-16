import { Generated } from 'kysely';

export interface EditionTable {
  edition: EditionTuple;
}

export interface EditionTuple {
  isbn: string;
  bookId: string;
  title: string;
  subtitle: string | null;
  publisher: string | null;
  publishedYear: number | null;
  language: string | null;
  coverUrl: string | null;
  createdAt: Generated<Date>;
}
