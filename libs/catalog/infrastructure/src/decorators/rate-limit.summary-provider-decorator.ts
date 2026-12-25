import { type FoundBook, type FoundSummary, SummaryProvider } from '@owned/catalog-application';
import type { TemporaryStore } from '@owned/temporary-store';

import { RateLimiter } from './rate-limiter';
import type { Timer } from './timer';

export class RateLimitSummaryProviderDecorator extends SummaryProvider {
  private readonly limiter: RateLimiter;

  constructor(
    name: string,
    private readonly provider: SummaryProvider,
    store: TemporaryStore,
    timer?: Timer,
  ) {
    super();
    this.limiter = new RateLimiter(name, store, timer);
  }

  async findSummaries(book: FoundBook): Promise<FoundSummary[]> {
    await this.limiter.waitForTurn();

    return this.provider.findSummaries(book);
  }
}
