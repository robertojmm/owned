import { type ManagedReader, ManagedReaders } from '@owned/admin-application';
import type { Auth } from '@owned/auth';
import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';

export class BetterAuthManagedReaders extends ManagedReaders {
  constructor(
    private readonly auth: Auth,
    private readonly uow: KyselyUnitOfWork<Database>,
  ) {
    super();
  }

  async find(userId: string): Promise<ManagedReader | undefined> {
    const row = await this.uow.db
      .selectFrom('user')
      .select(['id', 'username', 'displayUsername', 'name', 'role'])
      .where('id', '=', userId)
      .executeTakeFirst();

    return (
      row && {
        userId: row.id,
        username: row.displayUsername ?? row.username ?? row.name,
        role: row.role ?? '',
      }
    );
  }

  async ban(userId: string, reason: string | null): Promise<void> {
    const context = await this.auth.$context;

    await context.internalAdapter.updateUser(userId, {
      banned: true,
      banReason: reason,
      banExpires: null,
    });
    await context.internalAdapter.deleteUserSessions(userId);
  }

  async unban(userId: string): Promise<void> {
    const context = await this.auth.$context;

    await context.internalAdapter.updateUser(userId, {
      banned: false,
      banReason: null,
      banExpires: null,
    });
  }

  async setRole(userId: string, role: string): Promise<void> {
    const context = await this.auth.$context;

    await context.internalAdapter.updateUser(userId, { role });
  }

  async closeSessions(userId: string): Promise<void> {
    const context = await this.auth.$context;

    await context.internalAdapter.deleteUserSessions(userId);
  }

  async remove(userId: string): Promise<void> {
    await this.uow.db.deleteFrom('user').where('id', '=', userId).execute();
  }
}
