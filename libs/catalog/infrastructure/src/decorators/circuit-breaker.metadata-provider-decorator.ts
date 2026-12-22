import {
  type BookMatch,
  type BookSource,
  type FoundBook,
  type FoundBookInformation,
  type FoundEdition,
  type FoundEditionInformation,
  MetadataProvider,
  MetadataProviderUnavailableException,
  type TitleSearch,
} from '@owned/catalog-application';
import type { Nullish } from '@owned/custom-types';
import type { Isbn } from '@owned/shared-kernel';
import type { TemporaryStore } from '@owned/temporary-store';

const MAX_FAILURES_IN_A_ROW = 5;
const FAILURES_TTL_IN_SECONDS = 5 * 60;
const PAUSE_IN_SECONDS = 30;

type Operation = 'isbn' | 'title' | 'book' | 'editions' | 'information';

export class CircuitBreakerMetadataProviderDecorator extends MetadataProvider {
  constructor(
    private readonly name: string,
    private readonly provider: MetadataProvider,
    private readonly store: TemporaryStore,
  ) {
    super();
  }

  findByIsbn(isbn: Isbn): Promise<Nullish<BookMatch>> {
    return this.run('isbn', () => this.provider.findByIsbn(isbn));
  }

  searchByTitle(search: TitleSearch): Promise<BookMatch[]> {
    return this.run('title', () => this.provider.searchByTitle(search));
  }

  findBook(source: BookSource): Promise<Nullish<FoundBook>> {
    return this.run('book', () => this.provider.findBook(source));
  }

  findEditions(book: FoundBook): Promise<FoundEdition[]> {
    return this.run('editions', () => this.provider.findEditions(book));
  }

  findBookInformation(source: BookSource): Promise<Nullish<FoundBookInformation>> {
    return this.run('information', () => this.provider.findBookInformation(source));
  }

  findEditionInformation(isbn: Isbn): Promise<Nullish<FoundEditionInformation>> {
    return this.run('information', () => this.provider.findEditionInformation(isbn));
  }

  private async run<Result>(operation: Operation, ask: () => Promise<Result>): Promise<Result> {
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
