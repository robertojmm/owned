import { type Clock, UseCase } from '@owned/domain-driven-design-application';

import type { DemoAccounts } from '../ports/demo-accounts';
import { demoCutoff } from './start-demo.use-case';

export class CloseExpiredDemosUseCase extends UseCase<void, { closedCount: number }> {
  constructor(
    private readonly accounts: DemoAccounts,
    private readonly clock: Clock,
  ) {
    super();
  }

  async execute(): Promise<{ closedCount: number }> {
    return { closedCount: await this.accounts.closeOpenedBefore(demoCutoff(this.clock.now())) };
  }
}
