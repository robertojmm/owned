import { Credentials } from '@owned/account-application';
import type { NewPassword } from '@owned/account-domain';
import type { Auth } from '@owned/auth';
import type { Nullish } from '@owned/custom-types';
import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { UserId } from '@owned/shared-kernel';

export class BetterAuthCredentials extends Credentials {
  constructor(
    private readonly auth: Auth,
    private readonly uow: KyselyUnitOfWork<Database>,
  ) {
    super();
  }

  async findUserId(username: string): Promise<Nullish<UserId>> {
    const row = await this.uow.db
      .selectFrom('user')
      .select('id')
      .where('username', '=', username)
      .executeTakeFirst();

    return row && UserId.fromString(row.id);
  }

  async replacePassword(userId: UserId, password: NewPassword): Promise<void> {
    const context = await this.auth.$context;
    const hash = await context.password.hash(password.value);

    await context.internalAdapter.updatePassword(userId.toPrimitives(), hash);
    await context.internalAdapter.deleteUserSessions(userId.toPrimitives());
  }
}
