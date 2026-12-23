import { sql } from 'kysely';

import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { type ActivityItem, ActivityReader, type ActivitySearch } from '@owned/social-application';

import { toReaderCard } from './reader-card';

const LAST_CHANGE = sql<Date>`greatest(max(reading.updated_at), max(rating.updated_at), max(review.updated_at))`;

export class KyselyActivityReader extends ActivityReader {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async find({ viewerId, scope, since, before, limit }: ActivitySearch): Promise<ActivityItem[]> {
    const rows = await this.uow.db
      .selectFrom('reading')
      .innerJoin('book', 'book.id', 'reading.bookId')
      .innerJoin('user', 'user.id', 'reading.userId')
      .innerJoin('readerProfile', 'readerProfile.userId', 'reading.userId')
      .leftJoin('rating', join =>
        join
          .onRef('rating.userId', '=', 'reading.userId')
          .onRef('rating.bookId', '=', 'reading.bookId'),
      )
      .leftJoin('review', join =>
        join
          .onRef('review.userId', '=', 'reading.userId')
          .onRef('review.bookId', '=', 'reading.bookId'),
      )
      .select(({ selectFrom }) => [
        'reading.userId',
        'book.id as bookId',
        'book.title',
        'book.authors',
        'user.username',
        'user.displayUsername',
        'readerProfile.avatarStyle',
        'readerProfile.avatarSeed',
        'rating.stars',
        'review.text as reviewText',
        'review.hasSpoilers',
        sql<Date | null>`max(reading.updated_at) filter (where not reading.is_finished)`.as(
          'readingAt',
        ),
        sql<Date | null>`max(reading.updated_at) filter (where reading.is_finished)`.as(
          'finishedAt',
        ),
        sql<
          number | null
        >`max(floor(reading.page * 100.0 / reading.pages)::int) filter (where not reading.is_finished)`.as(
          'percent',
        ),
        LAST_CHANGE.as('at'),
        selectFrom('ownedBook')
          .leftJoin('edition', join =>
            join
              .onRef('edition.bookId', '=', 'ownedBook.bookId')
              .onRef('edition.isbn', '=', 'ownedBook.isbn'),
          )
          .select(sql<string>`coalesce(edition.cover_url, owned_book.label_cover_url)`.as('cover'))
          .whereRef('ownedBook.bookId', '=', 'book.id')
          .whereRef('ownedBook.userId', '=', 'reading.userId')
          .orderBy(sql`coalesce(edition.cover_url, owned_book.label_cover_url) is null`)
          .limit(1)
          .as('coverUrl'),
      ])
      .where('book.ownerId', 'is', null)
      .where('reading.userId', '!=', viewerId)
      .where('readerProfile.isPublic', '=', true)
      .where('user.username', 'is not', null)
      .where(({ or, eb }) => or([eb('user.banned', 'is', null), eb('user.banned', '=', false)]))
      .where(({ exists, selectFrom }) =>
        exists(
          selectFrom('ownedBook')
            .select('ownedBook.id')
            .whereRef('ownedBook.userId', '=', 'reading.userId')
            .whereRef('ownedBook.bookId', '=', 'reading.bookId'),
        ),
      )
      .where(({ exists, not, selectFrom }) => {
        const followed = exists(
          selectFrom('follow')
            .select('follow.followerId')
            .where('follow.followerId', '=', viewerId)
            .whereRef('follow.followedId', '=', 'reading.userId'),
        );

        return scope === 'followed' ? followed : not(followed);
      })
      .groupBy([
        'reading.userId',
        'book.id',
        'book.title',
        'book.authors',
        'user.username',
        'user.displayUsername',
        'readerProfile.avatarStyle',
        'readerProfile.avatarSeed',
        'rating.stars',
        'review.text',
        'review.hasSpoilers',
      ])
      .having(LAST_CHANGE, '>=', since)
      .$if(before !== undefined, query => query.having(LAST_CHANGE, '<', before as Date))
      .orderBy(LAST_CHANGE, 'desc')
      .orderBy('book.id')
      .limit(limit)
      .execute();

    return rows.map(row => {
      const isReading =
        row.readingAt !== null && (row.finishedAt === null || row.readingAt > row.finishedAt);

      return {
        reader: toReaderCard(row),
        book: {
          id: row.bookId,
          title: row.title,
          authors: row.authors ?? [],
          ...(row.coverUrl && { coverUrl: row.coverUrl }),
        },
        status: isReading ? 'reading' : 'finished',
        ...(isReading && row.percent !== null && { percent: row.percent }),
        ...(!isReading && row.stars && { rating: row.stars }),
        ...(!isReading &&
          row.reviewText && {
            review: { text: row.reviewText, hasSpoilers: row.hasSpoilers === true },
          }),
        at: new Date(row.at),
      };
    });
  }
}
