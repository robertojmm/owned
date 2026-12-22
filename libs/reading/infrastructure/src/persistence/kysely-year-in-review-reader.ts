import { type Expression, type SqlBool, sql } from 'kysely';

import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import {
  type YearCount,
  YearInReviewReader,
  type YearReadingRecord,
} from '@owned/reading-application';
import type { UserId } from '@owned/shared-kernel';

const isOwned = sql<SqlBool>`exists (
  select 1 from owned_book
  where owned_book.user_id = reading.user_id and owned_book.book_id = reading.book_id
)`;

export class KyselyYearInReviewReader extends YearInReviewReader {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async findReadings(userId: UserId, year: number): Promise<YearReadingRecord[]> {
    const rows = await this.uow.db
      .selectFrom('reading')
      .innerJoin('book', 'book.id', 'reading.bookId')
      .leftJoin('rating', join =>
        join
          .onRef('rating.userId', '=', 'reading.userId')
          .onRef('rating.bookId', '=', 'reading.bookId'),
      )
      .select([
        'reading.bookId',
        'book.title',
        'book.authors',
        'rating.stars',
        sql<boolean>`book.owner_id is not null`.as('isPrivate'),
        sql<string | null>`reading.started_on::text`.as('startedOn'),
        sql<string>`reading.finished_on::text`.as('finishedOn'),
        sql<string | null>`(
          select coalesce(edition.cover_url, owned_book.label_cover_url)
          from owned_book
          left join edition
            on edition.book_id = owned_book.book_id and edition.isbn = owned_book.isbn
          where owned_book.user_id = reading.user_id and owned_book.book_id = reading.book_id
          order by coalesce(edition.cover_url, owned_book.label_cover_url) is null,
            owned_book.created_at desc
          limit 1
        )`.as('coverUrl'),
        sql<number | null>`(
          select max(edition_information.page_count)
          from owned_book
          join edition_information on edition_information.isbn = owned_book.isbn
          where owned_book.user_id = reading.user_id and owned_book.book_id = reading.book_id
        )`.as('pageCount'),
        sql<string | null>`(
          select owned_book.isbn
          from owned_book
          left join edition_information on edition_information.isbn = owned_book.isbn
          where owned_book.user_id = reading.user_id and owned_book.book_id = reading.book_id
            and owned_book.isbn is not null and edition_information.isbn is null
          order by owned_book.created_at desc
          limit 1
        )`.as('missingIsbn'),
        sql<boolean>`exists (
          select 1 from reading as earlier
          where earlier.user_id = reading.user_id and earlier.book_id = reading.book_id
            and earlier.is_finished and earlier.id <> reading.id
            and (
              earlier.finished_on < reading.finished_on
              or (earlier.finished_on = reading.finished_on and earlier.created_at < reading.created_at)
            )
        )`.as('isReread'),
      ])
      .where('reading.userId', '=', userId.toPrimitives())
      .where('reading.isFinished', '=', true)
      .where(({ eb }) => finishedWithin(eb.ref('reading.finishedOn'), year))
      .where(isOwned)
      .execute();

    return rows.map(row => ({
      bookId: row.bookId,
      title: row.title,
      authors: row.authors ?? [],
      coverUrl: row.coverUrl,
      isPrivate: row.isPrivate,
      startedOn: row.startedOn,
      finishedOn: row.finishedOn,
      rating: row.stars,
      pageCount: row.pageCount,
      isbnToLookUp: row.pageCount === null ? row.missingIsbn : null,
      isReread: row.isReread,
    }));
  }

  async countByYear(userId: UserId): Promise<YearCount[]> {
    return this.uow.db
      .selectFrom('reading')
      .select([
        sql<number>`extract(year from reading.finished_on)::int`.as('year'),
        sql<number>`count(distinct reading.book_id)::int`.as('count'),
      ])
      .where('reading.userId', '=', userId.toPrimitives())
      .where('reading.isFinished', '=', true)
      .where('reading.finishedOn', 'is not', null)
      .where(isOwned)
      .groupBy(sql`extract(year from reading.finished_on)`)
      .execute();
  }

  async countAdded(userId: UserId, year: number): Promise<number> {
    const { count } = await this.uow.db
      .selectFrom('ownedBook')
      .select(sql<number>`count(distinct coalesce(book_id::text, id::text))::int`.as('count'))
      .where('userId', '=', userId.toPrimitives())
      .where('createdAt', '>=', new Date(Date.UTC(year, 0, 1)))
      .where('createdAt', '<', new Date(Date.UTC(year + 1, 0, 1)))
      .executeTakeFirstOrThrow();

    return count;
  }

  async countUndated(userId: UserId): Promise<number> {
    const { count } = await this.uow.db
      .selectFrom('reading')
      .select(sql<number>`count(*)::int`.as('count'))
      .where('reading.userId', '=', userId.toPrimitives())
      .where('reading.isFinished', '=', true)
      .where('reading.finishedOn', 'is', null)
      .where(isOwned)
      .executeTakeFirstOrThrow();

    return count;
  }
}

function finishedWithin(finishedOn: Expression<string | null>, year: number) {
  return sql<SqlBool>`${finishedOn} >= ${`${year}-01-01`}::date and ${finishedOn} < ${`${year + 1}-01-01`}::date`;
}
