import { MetadataProviderUnavailableException } from '@owned/catalog-application';
import type { TemporaryStore } from '@owned/temporary-store';

const MAX_FAILURES_IN_A_ROW = 5;
const FAILURES_TTL_IN_SECONDS = 5 * 60;
const PAUSE_IN_SECONDS = 30;

export class CircuitBreaker {
  constructor(
    private readonly name: string,
    private readonly store: TemporaryStore,
  ) {}

  async run<Result>(operation: string, ask: () => Promise<Result>): Promise<Result> {
    const pauseKey = `catalog:${this.name}:${operation}:paused`;
    const failuresKey = `catalog:${this.name}:${operation}:failures`;

    if (await this.store.get(pauseKey)) {
      throw new MetadataProviderUnavailableException(
        this.name,
        new Error('Paused after failing too many times in a row'),
      );
    }

    try {
      const result = await ask();
      await this.store.delete(failuresKey);

      return result;
    } catch (error) {
      if (error instanceof MetadataProviderUnavailableException) {
        const failures = await this.store.increment(failuresKey, FAILURES_TTL_IN_SECONDS);

        if (failures >= MAX_FAILURES_IN_A_ROW) {
          await this.store.set(pauseKey, true, PAUSE_IN_SECONDS);
        }
      }

      throw error;
    }
  }
}
