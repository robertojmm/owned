import { Credentials } from '@owned/account-application';
import type { NewPassword } from '@owned/account-domain';
import type { Auth } from '@owned/auth';
import type { Nullish } from '@owned/custom-types';
import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { UserId } from '@owned/shared-kernel';

const PASSWORD_PROVIDER = 'credential';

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

  async hash(password: NewPassword): Promise<string> {
    return (await this.auth.$context).password.hash(password.value);
  }

  async replacePassword(userId: UserId, passwordHash: string): Promise<void> {
    const id = userId.toPrimitives();

    await this.uow.db
      .updateTable('account')
      .set({ password: passwordHash, updatedAt: new Date() })
      .where('userId', '=', id)
      .where('providerId', '=', PASSWORD_PROVIDER)
      .where('accountId', '=', id)
      .execute();
    await this.uow.db.deleteFrom('session').where('userId', '=', id).execute();
  }
}
