import { sql } from 'kysely';

import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import {
  type BookReader,
  type BookReaders,
  BookReadersReader,
  type BookReview,
  type ReaderSummary,
} from '@owned/reading-application';
import { Avatar } from '@owned/reading-domain';
import type { BookId, UserId } from '@owned/shared-kernel';

interface ReaderRow {
  username: string | null | undefined;
  displayUsername: string | null | undefined;
  avatarStyle: string | null;
  avatarSeed: string | null;
}

const HELPFUL_COUNT = sql<number>`(select count(*)::int from review_vote where review_vote.review_id = review.id)`;

export class KyselyBookReadersReader extends BookReadersReader {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async isVisible(bookId: BookId, viewerId: UserId): Promise<boolean> {
    const book = await this.uow.db
      .selectFrom('book')
      .select('id')
      .where('id', '=', bookId.toPrimitives())
      .where(({ or, eb }) =>
        or([eb('ownerId', 'is', null), eb('ownerId', '=', viewerId.toPrimitives())]),
      )
      .executeTakeFirst();

    return Boolean(book);
  }

  async findReaders(bookId: BookId, viewerId: UserId, limit: number): Promise<BookReaders> {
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
      .select([
        'user.username',
        'user.displayUsername',
        'readerProfile.avatarStyle',
        'readerProfile.avatarSeed',
        'rating.stars',
        sql<boolean>`bool_or(not reading.is_finished)`.as('isReading'),
        sql<boolean>`bool_or(reading.is_finished)`.as('isRead'),
      ])
      .where('reading.bookId', '=', bookId.toPrimitives())
      .where('book.ownerId', 'is', null)
      .where('reading.userId', '!=', viewerId.toPrimitives())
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
      .groupBy([
        'user.id',
        'user.username',
        'user.displayUsername',
        'readerProfile.avatarStyle',
        'readerProfile.avatarSeed',
        'rating.stars',
      ])
      .orderBy(sql`max(reading.created_at) desc`)
      .orderBy('user.username')
      .execute();
    const toReader = (row: (typeof rows)[number]): BookReader => ({
      ...toSummary(row),
      rating: row.stars ?? undefined,
    });
    const reading = rows.filter(({ isReading }) => isReading);
    const read = rows.filter(({ isRead }) => isRead);

    return {
      reading: reading.slice(0, limit).map(toReader),
      read: read.slice(0, limit).map(toReader),
      readingCount: reading.length,
      readCount: read.length,
    };
  }

  async findReviews(bookId: BookId, viewerId: UserId, limit: number): Promise<BookReview[]> {
    const rows = await this.uow.db
      .selectFrom('review')
      .innerJoin('book', 'book.id', 'review.bookId')
      .innerJoin('user', 'user.id', 'review.userId')
      .leftJoin('readerProfile', join =>
        join
          .onRef('readerProfile.userId', '=', 'review.userId')
          .on('readerProfile.isPublic', '=', true),
      )
      .leftJoin('rating', join =>
        join
          .onRef('rating.userId', '=', 'review.userId')
          .onRef('rating.bookId', '=', 'review.bookId'),
      )
      .select(({ exists, selectFrom }) => [
        'user.username',
        'user.displayUsername',
        'readerProfile.avatarStyle',
        'readerProfile.avatarSeed',
        'rating.stars',
        'review.id',
        'review.text',
        'review.hasSpoilers',
        'review.updatedAt',
        HELPFUL_COUNT.as('helpfulCount'),
        exists(
          selectFrom('reviewVote')
            .select('reviewVote.reviewId')
            .whereRef('reviewVote.reviewId', '=', 'review.id')
            .where('reviewVote.voterId', '=', viewerId.toPrimitives()),
        ).as('isHelpful'),
      ])
      .where('review.bookId', '=', bookId.toPrimitives())
      .where('book.ownerId', 'is', null)
      .where('review.userId', '!=', viewerId.toPrimitives())
      .where(({ or, eb }) => or([eb('user.banned', 'is', null), eb('user.banned', '=', false)]))
      .orderBy(HELPFUL_COUNT, 'desc')
      .orderBy('review.updatedAt', 'desc')
      .limit(limit)
      .execute();

    return rows.map(row => ({
      id: row.id,
      author: row.avatarStyle && row.username ? toSummary(row) : undefined,
      rating: row.stars ?? undefined,
      text: row.text,
      hasSpoilers: row.hasSpoilers,
      writtenAt: row.updatedAt,
      helpfulCount: row.helpfulCount,
      isHelpful: Boolean(row.isHelpful),
    }));
  }

  async countHelpful(bookId: BookId, authorId: UserId): Promise<number> {
    const row = await this.uow.db
      .selectFrom('review')
      .innerJoin('reviewVote', 'reviewVote.reviewId', 'review.id')
      .select(sql<number>`count(*)::int`.as('count'))
      .where('review.bookId', '=', bookId.toPrimitives())
      .where('review.userId', '=', authorId.toPrimitives())
      .executeTakeFirst();

    return row?.count ?? 0;
  }
}

function toSummary({
  username,
  displayUsername,
  avatarStyle,
  avatarSeed,
}: ReaderRow): ReaderSummary {
  return {
    username: username ?? '',
    name: displayUsername || username || '',
    avatar: Avatar.create(avatarStyle ?? '', avatarSeed ?? '').toPrimitives(),
  };
}
