import { type Clock, UseCase } from '@owned/domain-driven-design-application';

import { DemosFullException } from '../exceptions/demos-full.exception';
import type { DemoAccounts } from '../ports/demo-accounts';
import type { DemoLibrary } from '../ports/demo-library';

export const MAX_OPEN_DEMOS = 300;
export const DEMO_LIFETIME_IN_HOURS = 24;
const ONE_HOUR_IN_MS = 60 * 60 * 1000;

export interface StartedDemo {
  cookies: string[];
  expiresAt: Date;
}

export class StartDemoUseCase extends UseCase<void, StartedDemo> {
  constructor(
    private readonly accounts: DemoAccounts,
    private readonly library: DemoLibrary,
    private readonly clock: Clock,
  ) {
    super();
  }

  async execute(): Promise<StartedDemo> {
    const now = this.clock.now();

    if ((await this.accounts.countOpenedSince(demoCutoff(now))) >= MAX_OPEN_DEMOS) {
      throw new DemosFullException();
    }

    const { userId, cookies } = await this.accounts.open();

    try {
      await this.library.fill(userId, now);
    } catch (error) {
      await this.accounts.close(userId);
      throw error;
    }

    return {
      cookies,
      expiresAt: new Date(now.getTime() + DEMO_LIFETIME_IN_HOURS * ONE_HOUR_IN_MS),
    };
  }
}

export function demoCutoff(now: Date): Date {
  return new Date(now.getTime() - DEMO_LIFETIME_IN_HOURS * ONE_HOUR_IN_MS);
}
