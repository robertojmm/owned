import { type ExpressionBuilder, sql } from 'kysely';

import type { Nullish } from '@owned/custom-types';
import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { type FollowList, Follows, type KnownReader } from '@owned/social-application';

import { toReaderCard } from './reader-card';

const notBanned = ({ or, eb }: ExpressionBuilder<Database, 'user'>) =>
  or([eb('user.banned', 'is', null), eb('user.banned', '=', false)]);

export class KyselyFollows extends Follows {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async findReader(username: string): Promise<Nullish<KnownReader>> {
    const row = await this.uow.db
      .selectFrom('user')
      .leftJoin('readerProfile', 'readerProfile.userId', 'user.id')
      .select([
        'user.id as userId',
        'user.username',
        'user.displayUsername',
        'readerProfile.avatarStyle',
        'readerProfile.avatarSeed',
        'readerProfile.isPublic',
      ])
      .where('user.username', '=', username.toLowerCase())
      .where(notBanned)
      .executeTakeFirst();

    if (!row?.username) {
      return undefined;
    }

    return { ...toReaderCard(row), userId: row.userId, isPublic: row.isPublic === true };
  }

  async follow(followerId: string, followedId: string): Promise<void> {
    await this.uow.db
      .insertInto('follow')
      .values({ followerId, followedId })
      .onConflict(conflict => conflict.doNothing())
      .execute();
  }

  async unfollow(followerId: string, followedId: string): Promise<void> {
    await this.uow.db
      .deleteFrom('follow')
      .where('followerId', '=', followerId)
      .where('followedId', '=', followedId)
      .execute();
  }

  async isFollowing(followerId: string, followedId: string): Promise<boolean> {
    const row = await this.uow.db
      .selectFrom('follow')
      .select('followerId')
      .where('followerId', '=', followerId)
      .where('followedId', '=', followedId)
      .executeTakeFirst();

    return Boolean(row);
  }

  async countFollowing(userId: string): Promise<number> {
    return this.count('followerId', userId);
  }

  async countFollowers(userId: string): Promise<number> {
    return this.count('followedId', userId);
  }

  async listFollowing(userId: string): Promise<FollowList> {
    return this.list('followerId', 'followedId', userId);
  }

  async listFollowers(userId: string): Promise<FollowList> {
    return this.list('followedId', 'followerId', userId);
  }

  private async count(side: 'followerId' | 'followedId', userId: string): Promise<number> {
    const { count } = await this.uow.db
      .selectFrom('follow')
      .select(sql<number>`count(*)::int`.as('count'))
      .where(side, '=', userId)
      .executeTakeFirstOrThrow();

    return count;
  }

  private async list(
    side: 'followerId' | 'followedId',
    other: 'followerId' | 'followedId',
    userId: string,
  ): Promise<FollowList> {
    const rows = await this.uow.db
      .selectFrom('follow')
      .innerJoin('user', 'user.id', `follow.${other}`)
      .leftJoin('readerProfile', 'readerProfile.userId', 'user.id')
      .select([
        'user.id as userId',
        'user.username',
        'user.displayUsername',
        'readerProfile.avatarStyle',
        'readerProfile.avatarSeed',
        'readerProfile.isPublic',
        'user.banned',
      ])
      .where(`follow.${side}`, '=', userId)
      .orderBy('follow.createdAt', 'desc')
      .execute();
    const shown = rows.filter(row => row.isPublic && row.username && !row.banned);

    return { shown: shown.map(toReaderCard), hiddenCount: rows.length - shown.length };
  }
}
