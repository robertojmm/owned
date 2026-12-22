import { randomBytes, randomUUID } from 'node:crypto';

import { DemoAccounts, type OpenedDemo } from '@owned/account-application';
import { type Auth, DEMO_ROLE } from '@owned/auth';
import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';

const NO_EMAIL_DOMAIN = 'no-email.invalid';
const DEMO_NAME = 'Demo';

export class BetterAuthDemoAccounts extends DemoAccounts {
  constructor(
    private readonly auth: Auth,
    private readonly uow: KyselyUnitOfWork<Database>,
  ) {
    super();
  }

  async open(): Promise<OpenedDemo> {
    const context = await this.auth.$context;
    const username = `demo_${randomBytes(5).toString('hex')}`;
    const password = randomBytes(24).toString('base64url');
    const user = await context.internalAdapter.createUser(
      {
        email: `${randomUUID()}@${NO_EMAIL_DOMAIN}`,
        emailVerified: false,
        name: DEMO_NAME,
        username,
        displayUsername: DEMO_NAME,
        role: DEMO_ROLE,
      },
      { method: 'anonymous' },
    );

    await context.internalAdapter.linkAccount({
      userId: user.id,
      providerId: 'credential',
      accountId: user.id,
      password: await context.password.hash(password),
    });

    const { headers } = await this.auth.api.signInUsername({
      body: { username, password },
      returnHeaders: true,
    });

    return { userId: user.id, cookies: headers.getSetCookie() };
  }

  async countOpenedSince(since: Date): Promise<number> {
    const { count } = await this.uow.db
      .selectFrom('user')
      .select(({ fn }) => fn.countAll<number>().as('count'))
      .where('role', '=', DEMO_ROLE)
      .where('createdAt', '>=', since)
      .executeTakeFirstOrThrow();

    return Number(count);
  }

  async close(userId: string): Promise<void> {
    await this.uow.db
      .deleteFrom('user')
      .where('id', '=', userId)
      .where('role', '=', DEMO_ROLE)
      .execute();
  }

  async closeOpenedBefore(before: Date): Promise<number> {
    const { numDeletedRows } = await this.uow.db
      .deleteFrom('user')
      .where('role', '=', DEMO_ROLE)
      .where('createdAt', '<', before)
      .executeTakeFirst();

    return Number(numDeletedRows);
  }
}
