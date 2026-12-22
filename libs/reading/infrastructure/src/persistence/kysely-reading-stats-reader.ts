import { type RawBuilder, type SqlBool, sql } from 'kysely';

import { DEMO_ROLE } from '@owned/auth';
import type { Nullish } from '@owned/custom-types';
import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { type ReadingCounts, ReadingStatsReader } from '@owned/reading-application';
import type { BookId, UserId } from '@owned/shared-kernel';

export class KyselyReadingStatsReader extends ReadingStatsReader {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async find(bookId: BookId, userId: UserId): Promise<Nullish<ReadingCounts>> {
    const id = bookId.toPrimitives();
    const book = await this.uow.db
      .selectFrom('book')
      .select('id')
      .where('id', '=', id)
      .where(({ or, eb }) =>
        or([eb('ownerId', 'is', null), eb('ownerId', '=', userId.toPrimitives())]),
      )
      .executeTakeFirst();

    if (!book) {
      return undefined;
    }

    const viewer = userId.toPrimitives();
    const ratings = await this.uow.db
      .selectFrom('rating')
      .select(['stars', sql<number>`count(*)::int`.as('count')])
      .where('bookId', '=', id)
      .where(isCounted(sql.ref('rating.user_id'), viewer))
      .groupBy('stars')
      .execute();
    const { readingCount, readCount } = await this.uow.db
      .selectFrom('reading')
      .select([
        sql<number>`(count(distinct user_id) filter (where not is_finished and exists (
          select from owned_book
          where owned_book.user_id = reading.user_id and owned_book.book_id = reading.book_id
        )))::int`.as('readingCount'),
        sql<number>`(count(distinct user_id) filter (where is_finished))::int`.as('readCount'),
      ])
      .where('bookId', '=', id)
      .where(isCounted(sql.ref('reading.user_id'), viewer))
      .executeTakeFirstOrThrow();

    return {
      ratings: new Map(ratings.map(({ stars, count }) => [stars, count])),
      readingCount,
      readCount,
    };
  }
}

function isCounted(userId: RawBuilder<unknown>, viewerId: string): RawBuilder<SqlBool> {
  return sql<SqlBool>`(${userId} = ${viewerId} or not exists (
    select from "user" where "user".id = ${userId} and "user".role = ${DEMO_ROLE}
  ))`;
}
