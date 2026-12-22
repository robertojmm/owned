import { randomUUID } from 'node:crypto';

import {
  type AdminActionEntry,
  type AdminActionName,
  AdminLog,
  type LoggedAdminAction,
} from '@owned/admin-application';
import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';

export class KyselyAdminLog extends AdminLog {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async record(entry: AdminActionEntry): Promise<void> {
    await this.uow.db
      .insertInto('adminAction')
      .values({ id: randomUUID(), ...entry })
      .execute();
  }

  async latest(limit: number): Promise<LoggedAdminAction[]> {
    const rows = await this.uow.db
      .selectFrom('adminAction')
      .selectAll()
      .orderBy('createdAt', 'desc')
      .orderBy('id')
      .limit(limit)
      .execute();

    return rows.map(row => ({
      ...row,
      adminId: row.adminId ?? '',
      action: row.action as AdminActionName,
    }));
  }
}
