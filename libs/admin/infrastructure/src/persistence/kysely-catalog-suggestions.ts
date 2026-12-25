import { sql } from 'kysely';

import {
  CatalogSuggestions,
  type NewSuggestion,
  type Page,
  type PageRequest,
  type Resolution,
  type StoredSuggestion,
  type SuggestedChanges,
  type SuggestionKind,
} from '@owned/admin-application';
import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';

export class KyselyCatalogSuggestions extends CatalogSuggestions {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async save(suggestion: NewSuggestion): Promise<string> {
    const { id } = await this.uow.db
      .insertInto('catalogSuggestion')
      .values({
        kind: suggestion.kind,
        userId: suggestion.userId,
        bookId: suggestion.bookId,
        isbn: suggestion.isbn ?? null,
        changes: JSON.stringify(suggestion.changes),
        before: JSON.stringify(suggestion.before),
        comment: suggestion.comment,
      })
      .onConflict(conflict =>
        conflict
          .expression(sql`user_id, book_id, coalesce(isbn, '')`)
          .where('outcome', 'is', null)
          .doUpdateSet({
            kind: sql`excluded.kind`,
            changes: sql`excluded.changes`,
            before: sql`excluded.before`,
            comment: sql`excluded.comment`,
            createdAt: sql`now()`,
          }),
      )
      .returning('id')
      .executeTakeFirstOrThrow();

    return id;
  }

  async findPending(id: string): Promise<StoredSuggestion | undefined> {
    const [row] = await this.select().where('catalogSuggestion.id', '=', id).execute();

    return row && toSuggestion(row);
  }

  async pendingOf(userId: string, bookId: string): Promise<StoredSuggestion[]> {
    const rows = await this.select()
      .where('catalogSuggestion.userId', '=', userId)
      .where('catalogSuggestion.bookId', '=', bookId)
      .orderBy('catalogSuggestion.createdAt')
      .execute();

    return rows.map(toSuggestion);
  }

  async countPendingBy(userId: string): Promise<number> {
    return this.count(this.pendingRows().where('userId', '=', userId));
  }

  async hasPending(userId: string, bookId: string, isbn?: string): Promise<boolean> {
    const row = await this.pendingRows()
      .select('id')
      .where('userId', '=', userId)
      .where('bookId', '=', bookId)
      .where(isbn ? sql<boolean>`isbn = ${isbn}` : sql<boolean>`isbn is null`)
      .executeTakeFirst();

    return row !== undefined;
  }

  async pending({ offset, limit }: PageRequest): Promise<Page<StoredSuggestion>> {
    const rows = await this.select()
      .orderBy('catalogSuggestion.createdAt')
      .orderBy('catalogSuggestion.id')
      .offset(offset)
      .limit(limit)
      .execute();

    return { rows: rows.map(toSuggestion), total: await this.countPending() };
  }

  async countPending(): Promise<number> {
    return this.count(this.pendingRows());
  }

  async resolve(id: string, { outcome, reason, reviewerId, at }: Resolution): Promise<void> {
    await this.uow.db
      .updateTable('catalogSuggestion')
      .set({ outcome, reason, reviewerId, resolvedAt: at })
      .where('id', '=', id)
      .where('outcome', 'is', null)
      .execute();
  }

  async withdraw(id: string, userId: string): Promise<boolean> {
    const { numDeletedRows } = await this.uow.db
      .deleteFrom('catalogSuggestion')
      .where('id', '=', id)
      .where('userId', '=', userId)
      .where('outcome', 'is', null)
      .executeTakeFirst();

    return Number(numDeletedRows) > 0;
  }

  async forgetResolvedBefore(date: Date): Promise<number> {
    const { numDeletedRows } = await this.uow.db
      .deleteFrom('catalogSuggestion')
      .where('outcome', 'is not', null)
      .where('resolvedAt', '<', date)
      .executeTakeFirst();

    return Number(numDeletedRows);
  }

  private pendingRows() {
    return this.uow.db.selectFrom('catalogSuggestion').where('outcome', 'is', null);
  }

  private async count(query: ReturnType<KyselyCatalogSuggestions['pendingRows']>): Promise<number> {
    const { count } = await query
      .select(sql<number>`count(*)::int`.as('count'))
      .executeTakeFirstOrThrow();

    return count;
  }

  private select() {
    return this.uow.db
      .selectFrom('catalogSuggestion')
      .innerJoin('user', 'user.id', 'catalogSuggestion.userId')
      .innerJoin('book', 'book.id', 'catalogSuggestion.bookId')
      .select([
        'catalogSuggestion.id',
        'catalogSuggestion.kind',
        'catalogSuggestion.userId',
        'catalogSuggestion.bookId',
        'catalogSuggestion.isbn',
        'catalogSuggestion.changes',
        'catalogSuggestion.before',
        'catalogSuggestion.comment',
        'catalogSuggestion.createdAt',
        'user.username',
        'user.displayUsername',
        'user.name',
        'book.title as bookTitle',
      ])
      .where('catalogSuggestion.outcome', 'is', null);
  }
}

interface SuggestionRow {
  id: string;
  kind: string;
  userId: string;
  bookId: string;
  isbn: string | null;
  changes: object;
  before: object;
  comment: string | null;
  createdAt: Date;
  username?: string | null;
  displayUsername?: string | null;
  name: string;
  bookTitle: string;
}

function toSuggestion(row: SuggestionRow): StoredSuggestion {
  return {
    id: row.id,
    kind: row.kind as SuggestionKind,
    userId: row.userId,
    bookId: row.bookId,
    ...(row.isbn && { isbn: row.isbn }),
    changes: row.changes as SuggestedChanges,
    before: row.before as SuggestedChanges,
    comment: row.comment,
    username: row.displayUsername || row.username || row.name,
    bookTitle: row.bookTitle,
    createdAt: row.createdAt,
  };
}
