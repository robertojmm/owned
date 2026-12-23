import { sql } from 'kysely';

import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { ReachedGoals } from '@owned/notifications-application';

export class KyselyReachedGoals extends ReachedGoals {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async findUnnoticed(year: number, userId?: string): Promise<string[]> {
    const start = `${year}-01-01`;
    const end = `${year + 1}-01-01`;
    let query = this.uow.db
      .selectFrom('readingGoal as goal')
      .select('goal.userId')
      .where('goal.year', '=', year)
      .where(
        sql<boolean>`(
          select count(*) from reading
          where reading.user_id = goal.user_id and reading.is_finished
            and coalesce(reading.finished_on, (reading.updated_at at time zone 'UTC')::date) >= ${start}::date
            and coalesce(reading.finished_on, (reading.updated_at at time zone 'UTC')::date) < ${end}::date
        ) >= goal.target`,
      )
      .where(({ not, exists, selectFrom }) =>
        not(
          exists(
            selectFrom('notification')
              .select('notification.id')
              .whereRef('notification.userId', '=', 'goal.userId')
              .where('notification.kind', '=', 'goal')
              .where('notification.groupKey', '=', String(year)),
          ),
        ),
      );

    if (userId) {
      query = query.where('goal.userId', '=', userId);
    }

    const rows = await query.execute();

    return rows.map(row => row.userId);
  }
}
