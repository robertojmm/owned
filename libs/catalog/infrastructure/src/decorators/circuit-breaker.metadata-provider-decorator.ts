import {
  type BookMatch,
  type BookSource,
  type FoundBook,
  type FoundBookInformation,
  type FoundEdition,
  type FoundEditionInformation,
  MetadataProvider,
  type TitleSearch,
} from '@owned/catalog-application';
import type { Nullish } from '@owned/custom-types';
import type { Isbn } from '@owned/shared-kernel';
import type { TemporaryStore } from '@owned/temporary-store';

import { CircuitBreaker } from './circuit-breaker';

type Operation = 'isbn' | 'title' | 'book' | 'editions' | 'information';

export class CircuitBreakerMetadataProviderDecorator extends MetadataProvider {
  private readonly breaker: CircuitBreaker;

  constructor(
    name: string,
    private readonly provider: MetadataProvider,
    store: TemporaryStore,
  ) {
    super();
    this.breaker = new CircuitBreaker(name, store);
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

  private run<Result>(operation: Operation, ask: () => Promise<Result>): Promise<Result> {
    return this.breaker.run(operation, ask);
  }
}
