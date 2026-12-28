import { sql } from 'kysely';

import {
  type CollectionEntryData,
  type PersonalData,
  PersonalDataReader,
} from '@owned/account-application';
import type { Nullish } from '@owned/custom-types';
import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import type { UserId } from '@owned/shared-kernel';

const USERNAME = sql<string>`coalesce("user".display_username, "user".username, "user".name)`;

export class KyselyPersonalDataReader extends PersonalDataReader {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async read(userId: UserId): Promise<Nullish<PersonalData>> {
    const id = userId.toPrimitives();
    const db = this.uow.db;
    const user = await db
      .selectFrom('user')
      .select(['username', 'displayUsername', 'name', 'createdAt'])
      .where('id', '=', id)
      .executeTakeFirst();

    if (!user) {
      return undefined;
    }

    const [
      profile,
      share,
      owned,
      wanted,
      readings,
      ratings,
      reviews,
      goals,
      following,
      suggestions,
      inviter,
      invitations,
    ] = await Promise.all([
      db
        .selectFrom('readerProfile')
        .select(['avatarStyle', 'avatarSeed', 'isPublic'])
        .where('userId', '=', id)
        .executeTakeFirst(),
      db.selectFrom('wishListShare').select('userId').where('userId', '=', id).executeTakeFirst(),
      this.entries('ownedBook', id),
      this.entries('wantedBook', id),
      db
        .selectFrom('reading')
        .innerJoin('book', 'book.id', 'reading.bookId')
        .select([
          'reading.bookId',
          'book.title',
          'book.authors',
          'reading.isFinished',
          sql<string | null>`reading.started_on::text`.as('startedOn'),
          sql<string | null>`reading.finished_on::text`.as('finishedOn'),
          'reading.page',
          'reading.pages',
        ])
        .where('reading.userId', '=', id)
        .orderBy('reading.createdAt')
        .execute(),
      db
        .selectFrom('rating')
        .innerJoin('book', 'book.id', 'rating.bookId')
        .select(['rating.bookId', 'book.title', 'book.authors', 'rating.stars', 'rating.createdAt'])
        .where('rating.userId', '=', id)
        .orderBy('rating.createdAt')
        .execute(),
      db
        .selectFrom('review')
        .innerJoin('book', 'book.id', 'review.bookId')
        .select([
          'review.bookId',
          'book.title',
          'book.authors',
          'review.text',
          'review.hasSpoilers',
          'review.createdAt',
          'review.updatedAt',
        ])
        .where('review.userId', '=', id)
        .orderBy('review.createdAt')
        .execute(),
      db
        .selectFrom('readingGoal')
        .select(['year', 'target'])
        .where('userId', '=', id)
        .orderBy('year')
        .execute(),
      db
        .selectFrom('follow')
        .innerJoin('user', 'user.id', 'follow.followedId')
        .select([
          sql<string>`coalesce("user".display_username, "user".username, "user".name)`.as(
            'username',
          ),
          'follow.createdAt',
        ])
        .where('follow.followerId', '=', id)
        .orderBy('follow.createdAt')
        .execute(),
      db
        .selectFrom('catalogSuggestion')
        .innerJoin('book', 'book.id', 'catalogSuggestion.bookId')
        .select([
          'catalogSuggestion.kind',
          'catalogSuggestion.bookId',
          'book.title',
          'catalogSuggestion.isbn',
          'catalogSuggestion.changes',
          'catalogSuggestion.comment',
          'catalogSuggestion.outcome',
          'catalogSuggestion.reason',
          'catalogSuggestion.createdAt',
          'catalogSuggestion.resolvedAt',
        ])
        .where('catalogSuggestion.userId', '=', id)
        .orderBy('catalogSuggestion.createdAt')
        .execute(),
      db
        .selectFrom('invitation')
        .innerJoin('user', 'user.id', 'invitation.invitedBy')
        .select(USERNAME.as('username'))
        .where('invitation.userId', '=', id)
        .executeTakeFirst(),
      db
        .selectFrom('invitation')
        .leftJoin('user', 'user.id', 'invitation.userId')
        .select([
          'invitation.createdAt',
          'invitation.expiresAt',
          'invitation.usedAt',
          sql<string | null>`coalesce("user".display_username, "user".username)`.as('joinedAs'),
        ])
        .where('invitation.invitedBy', '=', id)
        .orderBy('invitation.createdAt')
        .execute(),
    ]);

    return {
      account: {
        username: user.displayUsername ?? user.username ?? user.name,
        name: user.name,
        memberSince: user.createdAt,
      },
      profile,
      sharesWishList: share !== undefined,
      owned,
      wanted,
      readings,
      ratings: ratings.map(({ createdAt, ...rating }) => ({ ...rating, ratedAt: createdAt })),
      reviews: reviews.map(({ createdAt, ...review }) => ({ ...review, writtenAt: createdAt })),
      goals,
      following: following.map(({ username, createdAt }) => ({ username, followedAt: createdAt })),
      suggestions: suggestions.map(({ createdAt, ...suggestion }) => ({
        ...suggestion,
        suggestedAt: createdAt,
      })),
      invitedBy: inviter?.username ?? null,
      invitations,
    };
  }

  private async entries(
    table: 'ownedBook' | 'wantedBook',
    userId: string,
  ): Promise<CollectionEntryData[]> {
    const rows = await this.uow.db
      .selectFrom(`${table} as entry` as 'ownedBook as entry')
      .leftJoin('book', 'book.id', 'entry.bookId')
      .leftJoin('edition', join =>
        join.onRef('edition.isbn', '=', 'entry.isbn').onRef('edition.bookId', '=', 'entry.bookId'),
      )
      .select(eb => [
        'entry.bookId',
        'entry.isbn',
        eb.fn.coalesce('book.title', 'entry.labelTitle').as('title'),
        'book.authors',
        'edition.title as editionTitle',
        'edition.publisher',
        'edition.publishedYear',
        eb('book.ownerId', 'is not', null).as('isAddedByHand'),
        (table === 'ownedBook' ? sql<string[] | null>`entry.formats` : sql<null>`null`).as(
          'formats',
        ),
        'entry.createdAt',
      ])
      .where('entry.userId', '=', userId)
      .orderBy('entry.createdAt')
      .execute();

    return rows.map(({ createdAt, authors, isAddedByHand, ...row }) => ({
      ...row,
      authors: authors ?? [],
      isAddedByHand: Boolean(isAddedByHand),
      addedAt: createdAt,
    }));
  }
}
