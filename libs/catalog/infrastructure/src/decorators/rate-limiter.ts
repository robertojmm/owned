import { MetadataProviderBusyException } from '@owned/catalog-application';
import type { TemporaryStore } from '@owned/temporary-store';

import { SYSTEM_TIMER, type Timer } from './timer';

const ONE_SECOND_IN_MS = 1_000;
const MAX_WAIT_IN_MS = 3_000;
const TURN_TTL_IN_SECONDS = 10;

export class RateLimiter {
  constructor(
    private readonly name: string,
    private readonly store: TemporaryStore,
    private readonly timer: Timer = SYSTEM_TIMER,
  ) {}

  async waitForTurn(): Promise<void> {
    const deadline = this.timer.now() + MAX_WAIT_IN_MS;

    while (!(await this.takeTurn())) {
      const now = this.timer.now();
      const nextSecond = (Math.floor(now / ONE_SECOND_IN_MS) + 1) * ONE_SECOND_IN_MS;

      if (nextSecond > deadline) {
        throw new MetadataProviderBusyException(this.name);
      }

      await this.timer.wait(nextSecond - now);
    }
  }

  private async takeTurn(): Promise<boolean> {
    const second = Math.floor(this.timer.now() / ONE_SECOND_IN_MS);
    const requests = await this.store.increment(
      `catalog:${this.name}:turn:${second}`,
      TURN_TTL_IN_SECONDS,
    );

    return requests === 1;
  }
}
