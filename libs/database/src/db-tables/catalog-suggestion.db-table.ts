import type { ColumnType, Generated } from 'kysely';

export interface CatalogSuggestionTable {
  catalogSuggestion: CatalogSuggestionTuple;
}

export interface CatalogSuggestionTuple {
  id: Generated<string>;
  userId: string;
  bookId: string;
  kind: ColumnType<string, string | undefined, string>;
  isbn: string | null;
  changes: ColumnType<object, string, string>;
  before: ColumnType<object, string, string>;
  comment: string | null;
  outcome: string | null;
  reason: string | null;
  reviewerId: string | null;
  createdAt: Generated<Date>;
  resolvedAt: Date | null;
}
