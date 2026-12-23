import type { Database } from '@owned/database';
import { type Clock, UseCase } from '@owned/domain-driven-design-application';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';

export const OPERATIONS_KEPT_FOR_DAYS = 30;

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export class ForgetOldOperationsUseCase extends UseCase<void, { forgottenCount: number }> {
  constructor(
    private readonly uow: KyselyUnitOfWork<Database>,
    private readonly clock: Clock,
  ) {
    super();
  }

  async execute(): Promise<{ forgottenCount: number }> {
    const cutoff = new Date(this.clock.now().getTime() - OPERATIONS_KEPT_FOR_DAYS * DAY_IN_MS);
    const { numDeletedRows } = await this.uow.db
      .deleteFrom('processedOperation')
      .where('processedAt', '<', cutoff)
      .executeTakeFirst();

    return { forgottenCount: Number(numDeletedRows) };
  }
}
