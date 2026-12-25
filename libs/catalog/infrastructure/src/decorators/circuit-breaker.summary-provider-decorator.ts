import { type FoundBook, type FoundSummary, SummaryProvider } from '@owned/catalog-application';
import type { TemporaryStore } from '@owned/temporary-store';

import { CircuitBreaker } from './circuit-breaker';

export class CircuitBreakerSummaryProviderDecorator extends SummaryProvider {
  private readonly breaker: CircuitBreaker;

  constructor(
    name: string,
    private readonly provider: SummaryProvider,
    store: TemporaryStore,
  ) {
    super();
    this.breaker = new CircuitBreaker(name, store);
  }

  findSummaries(book: FoundBook): Promise<FoundSummary[]> {
    return this.breaker.run('summaries', () => this.provider.findSummaries(book));
  }
}
