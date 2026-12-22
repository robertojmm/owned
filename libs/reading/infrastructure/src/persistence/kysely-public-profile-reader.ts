import { sql } from 'kysely';

import type { Nullish } from '@owned/custom-types';
import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import {
  type ProfileBook,
  PublicProfileReader,
  type PublicReader,
  type ReaderBooks,
} from '@owned/reading-application';
import { UserId } from '@owned/shared-kernel';

export class KyselyPublicProfileReader extends PublicProfileReader {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async findReader(username: string): Promise<Nullish<PublicReader>> {
    const row = await this.uow.db
      .selectFrom('user')
      .select(['id', 'name', 'username', 'displayUsername', 'createdAt'])
      .where('username', '=', username)
      .where(({ or, eb }) => or([eb('banned', 'is', null), eb('banned', '=', false)]))
      .executeTakeFirst();

    if (!row?.username) {
      return undefined;
    }

    return {
      userId: UserId.fromString(row.id),
      username: row.username,
      name: row.displayUsername || row.username,
      memberSince: row.createdAt,
    };
  }

  async findBooks(userId: UserId): Promise<ReaderBooks> {
    const id = userId.toPrimitives();
    const { ownedCount } = await this.uow.db
      .selectFrom('ownedBook')
      .select(sql<number>`count(distinct coalesce(book_id::text, id::text))::int`.as('ownedCount'))
      .where('userId', '=', id)
      .executeTakeFirstOrThrow();
    const rows = await this.uow.db
      .selectFrom('reading')
      .innerJoin('book', 'book.id', 'reading.bookId')
      .leftJoin('rating', join =>
        join
          .onRef('rating.userId', '=', 'reading.userId')
          .onRef('rating.bookId', '=', 'reading.bookId'),
      )
      .select(({ selectFrom }) => [
        'book.id',
        'book.title',
        'book.authors',
        'book.ownerId',
        'rating.stars',
        sql<boolean>`bool_or(not reading.is_finished)`.as('isReading'),
        sql<boolean>`bool_or(reading.is_finished)`.as('isRead'),
        selectFrom('ownedBook')
          .leftJoin('edition', join =>
            join
              .onRef('edition.bookId', '=', 'ownedBook.bookId')
              .onRef('edition.isbn', '=', 'ownedBook.isbn'),
          )
          .select(sql<string>`coalesce(edition.cover_url, owned_book.label_cover_url)`.as('cover'))
          .whereRef('ownedBook.bookId', '=', 'book.id')
          .where('ownedBook.userId', '=', id)
          .orderBy(sql`coalesce(edition.cover_url, owned_book.label_cover_url) is null`)
          .orderBy('ownedBook.createdAt', 'desc')
          .limit(1)
          .as('coverUrl'),
      ])
      .where('reading.userId', '=', id)
      .where(({ exists, selectFrom }) =>
        exists(
          selectFrom('ownedBook')
            .select('ownedBook.id')
            .whereRef('ownedBook.userId', '=', 'reading.userId')
            .whereRef('ownedBook.bookId', '=', 'reading.bookId'),
        ),
      )
      .groupBy(['book.id', 'book.title', 'book.authors', 'book.ownerId', 'rating.stars'])
      .orderBy(sql`max(reading.finished_on) desc nulls last`)
      .orderBy(sql`max(reading.created_at) desc`)
      .orderBy('book.title')
      .execute();
    const shown = rows.filter(({ ownerId }) => ownerId === null);
    const toBook = (row: (typeof rows)[number]): ProfileBook => ({
      bookId: row.id,
      title: row.title,
      authors: row.authors ?? [],
      coverUrl: row.coverUrl ?? undefined,
      rating: row.stars ?? undefined,
    });

    return {
      ownedCount,
      readCount: rows.filter(({ isRead }) => isRead).length,
      reading: shown.filter(({ isReading }) => isReading).map(toBook),
      read: shown.filter(({ isRead }) => isRead).map(toBook),
    };
  }
}
