import { ColumnType, Generated } from 'kysely';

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
  isCoverBorrowed: Generated<boolean>;
  coverChosenAt: ColumnType<Date | null, never, Date | null>;
  automaticCoverUrl: ColumnType<string | null, never, string | null>;
  isAutomaticCoverBorrowed: Generated<boolean>;
  ownerId: ColumnType<string | null, string | undefined, never>;
  createdAt: Generated<Date>;
}
