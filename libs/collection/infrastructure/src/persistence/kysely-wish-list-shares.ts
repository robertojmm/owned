import { type WishListOwner, WishListShares } from '@owned/collection-application';
import { ShareToken } from '@owned/collection-domain';
import type { Nullish } from '@owned/custom-types';
import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { UserId } from '@owned/shared-kernel';

export class KyselyWishListShares extends WishListShares {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async findToken(userId: UserId): Promise<Nullish<ShareToken>> {
    const row = await this.uow.db
      .selectFrom('wishListShare')
      .select('token')
      .where('userId', '=', userId.toPrimitives())
      .executeTakeFirst();

    return row && ShareToken.fromString(row.token);
  }

  async findOwner(token: ShareToken): Promise<Nullish<WishListOwner>> {
    const row = await this.uow.db
      .selectFrom('wishListShare')
      .innerJoin('user', 'user.id', 'wishListShare.userId')
      .select(['user.id', 'user.name', 'user.username', 'user.displayUsername'])
      .where('wishListShare.token', '=', token.toPrimitives())
      .where(({ or, eb }) => or([eb('user.banned', 'is', null), eb('user.banned', '=', false)]))
      .executeTakeFirst();

    return (
      row && {
        userId: UserId.fromString(row.id),
        name: row.displayUsername || row.username || row.name,
      }
    );
  }

  async save(userId: UserId, token: ShareToken): Promise<void> {
    await this.uow.db
      .insertInto('wishListShare')
      .values({ userId: userId.toPrimitives(), token: token.toPrimitives() })
      .onConflict(conflict =>
        conflict
          .column('userId')
          .doUpdateSet({ token: token.toPrimitives(), createdAt: new Date() }),
      )
      .execute();
  }

  async remove(userId: UserId): Promise<void> {
    await this.uow.db
      .deleteFrom('wishListShare')
      .where('userId', '=', userId.toPrimitives())
      .execute();
  }
}
