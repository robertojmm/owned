import type { Nullish } from '@owned/custom-types';
import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { ReaderProfileRepository } from '@owned/reading-application';
import { Avatar, ReaderProfile } from '@owned/reading-domain';
import type { UserId } from '@owned/shared-kernel';

export class KyselyReaderProfileRepository extends ReaderProfileRepository {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async find(userId: UserId): Promise<Nullish<ReaderProfile>> {
    const row = await this.uow.db
      .selectFrom('readerProfile')
      .select(['avatarStyle', 'avatarSeed', 'isPublic'])
      .where('userId', '=', userId.toPrimitives())
      .executeTakeFirst();

    return (
      row && new ReaderProfile(userId, Avatar.create(row.avatarStyle, row.avatarSeed), row.isPublic)
    );
  }

  async save({ userId, avatar, isPublic }: ReaderProfile): Promise<void> {
    const values = { avatarStyle: avatar.style, avatarSeed: avatar.seed, isPublic };

    await this.uow.db
      .insertInto('readerProfile')
      .values({ userId: userId.toPrimitives(), ...values })
      .onConflict(conflict =>
        conflict.column('userId').doUpdateSet({ ...values, updatedAt: new Date() }),
      )
      .execute();
  }
}
