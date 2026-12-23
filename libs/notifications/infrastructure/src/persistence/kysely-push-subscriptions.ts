import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import {
  type PushLocale,
  type PushSubscription,
  PushSubscriptions,
} from '@owned/notifications-application';

export class KyselyPushSubscriptions extends PushSubscriptions {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async save(subscription: PushSubscription): Promise<void> {
    await this.uow.db
      .insertInto('pushSubscription')
      .values(subscription)
      .onConflict(conflict =>
        conflict.column('endpoint').doUpdateSet({
          userId: subscription.userId,
          p256dh: subscription.p256dh,
          auth: subscription.auth,
          locale: subscription.locale,
          createdAt: new Date(),
        }),
      )
      .execute();
  }

  async remove(userId: string, endpoint: string): Promise<void> {
    await this.uow.db
      .deleteFrom('pushSubscription')
      .where('userId', '=', userId)
      .where('endpoint', '=', endpoint)
      .execute();
  }

  async findFor(userId: string): Promise<PushSubscription[]> {
    const rows = await this.uow.db
      .selectFrom('pushSubscription')
      .select(['endpoint', 'userId', 'p256dh', 'auth', 'locale'])
      .where('userId', '=', userId)
      .execute();

    return rows.map(row => ({ ...row, locale: row.locale as PushLocale }));
  }

  async forget(endpoint: string): Promise<void> {
    await this.uow.db.deleteFrom('pushSubscription').where('endpoint', '=', endpoint).execute();
  }

  async keepNewest(userId: string, count: number): Promise<void> {
    const kept = this.uow.db
      .selectFrom('pushSubscription')
      .select('endpoint')
      .where('userId', '=', userId)
      .orderBy('createdAt', 'desc')
      .limit(count);

    await this.uow.db
      .deleteFrom('pushSubscription')
      .where('userId', '=', userId)
      .where('endpoint', 'not in', kept)
      .execute();
  }
}
