import { sql } from 'kysely';

import { type ShelfEntry, type ShelfList, ShelfReader } from '@owned/collection-application';
import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import type { UserId } from '@owned/shared-kernel';

const TABLES = { owned: 'ownedBook', wanted: 'wantedBook' } as const;

export class KyselyShelfReader extends ShelfReader {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async findNewestFirst(list: ShelfList, userId: UserId): Promise<ShelfEntry[]> {
    const rows = await this.uow.db
      .selectFrom(`${TABLES[list]} as entry` as 'ownedBook as entry')
      .leftJoin('book', 'book.id', 'entry.bookId')
      .leftJoin('edition', join =>
        join.onRef('edition.bookId', '=', 'entry.bookId').onRef('edition.isbn', '=', 'entry.isbn'),
      )
      .select(({ exists, selectFrom }) => [
        'entry.id',
        'entry.createdAt',
        'entry.bookId',
        'entry.isbn',
        'entry.labelTitle',
        'entry.labelCoverUrl',
        (list === 'owned' ? sql<string[] | null>`entry.formats` : sql<null>`null`).as('formats'),
        'book.title as bookTitle',
        'book.authors',
        'edition.title as editionTitle',
        'edition.publisher',
        'edition.publishedYear',
        'edition.coverUrl',
        exists(
          selectFrom('bookSource')
            .select('bookSource.bookId')
            .whereRef('bookSource.bookId', '=', 'entry.bookId'),
        ).as('hasSource'),
      ])
      .where('entry.userId', '=', userId.toPrimitives())
      .orderBy('entry.createdAt', 'desc')
      .orderBy('entry.id')
      .execute();

    return rows.map(row => ({
      id: row.id,
      addedAt: row.createdAt,
      isbn: row.isbn ?? undefined,
      formats: row.formats ?? undefined,
      label: row.labelTitle
        ? { title: row.labelTitle, coverUrl: row.labelCoverUrl ?? undefined }
        : undefined,
      book:
        row.bookId && row.bookTitle
          ? {
              id: row.bookId,
              title: row.bookTitle,
              authors: row.authors ?? [],
              isManual: !row.hasSource,
            }
          : undefined,
      edition: row.editionTitle
        ? {
            title: row.editionTitle,
            publisher: row.publisher ?? undefined,
            publishedYear: row.publishedYear ?? undefined,
            coverUrl: row.coverUrl ?? undefined,
          }
        : undefined,
    }));
  }
}
