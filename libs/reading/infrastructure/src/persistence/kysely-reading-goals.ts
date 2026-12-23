import { sql } from 'kysely';

import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { ReadingGoals } from '@owned/reading-application';
import { ReadingGoal } from '@owned/reading-domain';
import type { UserId } from '@owned/shared-kernel';

export class KyselyReadingGoals extends ReadingGoals {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async find(userId: UserId, year: number): Promise<ReadingGoal | undefined> {
    const row = await this.uow.db
      .selectFrom('readingGoal')
      .select('target')
      .where('userId', '=', userId.toPrimitives())
      .where('year', '=', year)
      .executeTakeFirst();

    return row && ReadingGoal.fromNumber(row.target);
  }

  async save(userId: UserId, year: number, goal: ReadingGoal): Promise<void> {
    const target = goal.toPrimitives();

    await this.uow.db
      .insertInto('readingGoal')
      .values({ userId: userId.toPrimitives(), year, target })
      .onConflict(conflict =>
        conflict.columns(['userId', 'year']).doUpdateSet({ target, updatedAt: sql`now()` }),
      )
      .execute();
  }

  async remove(userId: UserId, year: number): Promise<void> {
    await this.uow.db
      .deleteFrom('readingGoal')
      .where('userId', '=', userId.toPrimitives())
      .where('year', '=', year)
      .execute();
  }

  async countFinished(userId: UserId, year: number): Promise<number> {
    const start = `${year}-01-01`;
    const end = `${year + 1}-01-01`;
    const { count } = await this.uow.db
      .selectFrom('reading')
      .select(sql<number>`count(*)::int`.as('count'))
      .where('userId', '=', userId.toPrimitives())
      .where('isFinished', '=', true)
      .where(
        sql<boolean>`coalesce(reading.finished_on, (reading.updated_at at time zone 'UTC')::date) >= ${start}::date`,
      )
      .where(
        sql<boolean>`coalesce(reading.finished_on, (reading.updated_at at time zone 'UTC')::date) < ${end}::date`,
      )
      .executeTakeFirstOrThrow();

    return count;
  }
}
