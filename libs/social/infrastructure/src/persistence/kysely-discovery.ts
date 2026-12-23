import { sql } from 'kysely';

import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { Discovery, type RatedInCommon, type Recommendation } from '@owned/social-application';

import { toReaderCard } from './reader-card';

interface RaterRow {
  userId: string;
  username: string;
  displayUsername: string | null;
  avatarStyle: string;
  avatarSeed: string;
}

export class KyselyDiscovery extends Discovery {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async findRatedInCommon(viewerId: string): Promise<RatedInCommon[]> {
    const rows = await this.uow.db
      .selectFrom('rating as mine')
      .innerJoin('rating as theirs', join =>
        join.onRef('theirs.bookId', '=', 'mine.bookId').onRef('theirs.userId', '!=', 'mine.userId'),
      )
      .innerJoin('book', 'book.id', 'mine.bookId')
      .innerJoin('user', 'user.id', 'theirs.userId')
      .innerJoin('readerProfile', 'readerProfile.userId', 'theirs.userId')
      .select(({ exists, selectFrom }) => [
        'theirs.userId',
        'user.username',
        'user.displayUsername',
        'readerProfile.avatarStyle',
        'readerProfile.avatarSeed',
        'mine.bookId',
        'mine.stars as mine',
        'theirs.stars as theirs',
        exists(
          selectFrom('follow')
            .select('follow.followerId')
            .where('follow.followerId', '=', viewerId)
            .whereRef('follow.followedId', '=', 'theirs.userId'),
        ).as('isFollowed'),
      ])
      .where('mine.userId', '=', viewerId)
      .where('book.ownerId', 'is', null)
      .where('readerProfile.isPublic', '=', true)
      .where('user.username', 'is not', null)
      .where(({ or, eb }) => or([eb('user.banned', 'is', null), eb('user.banned', '=', false)]))
      .execute();

    return rows.map(row => ({
      reader: toReaderCard(row),
      readerId: row.userId,
      isFollowed: Boolean(row.isFollowed),
      bookId: row.bookId,
      theirs: row.theirs,
      mine: row.mine,
    }));
  }

  async findFollowedIds(viewerId: string): Promise<string[]> {
    const rows = await this.uow.db
      .selectFrom('follow')
      .select('followedId')
      .where('followerId', '=', viewerId)
      .execute();

    return rows.map(({ followedId }) => followedId);
  }

  async findRecommendations(
    viewerId: string,
    readerIds: string[],
    limit: number,
  ): Promise<Recommendation[]> {
    const rows = await this.uow.db
      .selectFrom('rating')
      .innerJoin('book', 'book.id', 'rating.bookId')
      .innerJoin('user', 'user.id', 'rating.userId')
      .innerJoin('readerProfile', 'readerProfile.userId', 'rating.userId')
      .select(({ selectFrom }) => [
        'book.id',
        'book.title',
        'book.authors',
        sql<number>`count(*)::int`.as('raterCount'),
        sql<number>`avg(rating.stars)::float`.as('average'),
        sql<RaterRow[]>`json_agg(json_build_object(
          'userId', "user".id,
          'username', "user".username,
          'displayUsername', "user".display_username,
          'avatarStyle', reader_profile.avatar_style,
          'avatarSeed', reader_profile.avatar_seed
        ) order by rating.stars desc, rating.updated_at desc)`.as('raters'),
        selectFrom('edition')
          .select('edition.coverUrl')
          .whereRef('edition.bookId', '=', 'book.id')
          .where('edition.coverUrl', 'is not', null)
          .orderBy('edition.isbn')
          .limit(1)
          .as('coverUrl'),
      ])
      .where('rating.userId', 'in', readerIds)
      .where('rating.stars', '>=', 4)
      .where('book.ownerId', 'is', null)
      .where('readerProfile.isPublic', '=', true)
      .where('user.username', 'is not', null)
      .where(({ or, eb }) => or([eb('user.banned', 'is', null), eb('user.banned', '=', false)]))
      .where(({ not, exists, selectFrom }) =>
        not(
          exists(
            selectFrom('ownedBook')
              .select('ownedBook.id')
              .where('ownedBook.userId', '=', viewerId)
              .whereRef('ownedBook.bookId', '=', 'book.id'),
          ),
        ),
      )
      .where(({ not, exists, selectFrom }) =>
        not(
          exists(
            selectFrom('wantedBook')
              .select('wantedBook.id')
              .where('wantedBook.userId', '=', viewerId)
              .whereRef('wantedBook.bookId', '=', 'book.id'),
          ),
        ),
      )
      .groupBy(['book.id', 'book.title', 'book.authors'])
      .orderBy(sql`count(*)`, 'desc')
      .orderBy(sql`avg(rating.stars)`, 'desc')
      .orderBy('book.title')
      .limit(limit)
      .execute();

    return rows.map(row => ({
      book: {
        id: row.id,
        title: row.title,
        authors: row.authors ?? [],
        ...(row.coverUrl && { coverUrl: row.coverUrl }),
      },
      raters: row.raters.slice(0, 3).map(toReaderCard),
      raterCount: row.raterCount,
      average: Math.round(row.average * 10) / 10,
    }));
  }
}
