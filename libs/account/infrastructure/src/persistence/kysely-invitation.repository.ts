import { InvitationRepository, type NewInvitation } from '@owned/account-application';
import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import type { UserId } from '@owned/shared-kernel';

export class KyselyInvitationRepository extends InvitationRepository {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async lockInviter(inviterId: UserId): Promise<void> {
    await this.uow.db
      .selectFrom('user')
      .select('id')
      .where('id', '=', inviterId.toPrimitives())
      .forUpdate()
      .execute();
  }

  async countWaiting(inviterId: UserId, now: Date): Promise<number> {
    const { count } = await this.uow.db
      .selectFrom('invitation')
      .select(({ fn }) => fn.countAll<number>().as('count'))
      .where('invitedBy', '=', inviterId.toPrimitives())
      .where('usedAt', 'is', null)
      .where('expiresAt', '>', now)
      .executeTakeFirstOrThrow();

    return Number(count);
  }

  async save({ hash, inviterId, createdAt, expiresAt }: NewInvitation): Promise<void> {
    await this.uow.db
      .insertInto('invitation')
      .values({ codeHash: hash, invitedBy: inviterId.toPrimitives(), createdAt, expiresAt })
      .execute();
  }

  async isOpen(hash: string, now: Date): Promise<boolean> {
    const row = await this.uow.db
      .selectFrom('invitation')
      .select('codeHash')
      .where('codeHash', '=', hash)
      .where('usedAt', 'is', null)
      .where('expiresAt', '>', now)
      .executeTakeFirst();

    return row !== undefined;
  }

  async claim(hash: string, now: Date): Promise<boolean> {
    const row = await this.uow.db
      .updateTable('invitation')
      .set({ usedAt: now })
      .where('codeHash', '=', hash)
      .where('usedAt', 'is', null)
      .where('expiresAt', '>', now)
      .returning('codeHash')
      .executeTakeFirst();

    return row !== undefined;
  }

  async release(hash: string): Promise<void> {
    await this.uow.db
      .updateTable('invitation')
      .set({ usedAt: null })
      .where('codeHash', '=', hash)
      .where('userId', 'is', null)
      .execute();
  }

  async assign(hash: string, userId: UserId): Promise<void> {
    await this.uow.db
      .updateTable('invitation')
      .set({ userId: userId.toPrimitives() })
      .where('codeHash', '=', hash)
      .execute();
  }

  async deleteExpired(now: Date): Promise<number> {
    const { numDeletedRows } = await this.uow.db
      .deleteFrom('invitation')
      .where('usedAt', 'is', null)
      .where('expiresAt', '<=', now)
      .executeTakeFirst();

    return Number(numDeletedRows);
  }
}
