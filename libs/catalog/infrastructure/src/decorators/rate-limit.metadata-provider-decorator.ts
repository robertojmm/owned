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

import { RateLimiter } from './rate-limiter';
import type { Timer } from './timer';

export class RateLimitMetadataProviderDecorator extends MetadataProvider {
  private readonly limiter: RateLimiter;

  constructor(
    name: string,
    private readonly provider: MetadataProvider,
    store: TemporaryStore,
    timer?: Timer,
  ) {
    super();
    this.limiter = new RateLimiter(name, store, timer);
  }

  async findByIsbn(isbn: Isbn): Promise<Nullish<BookMatch>> {
    await this.waitForTurn();

    return this.provider.findByIsbn(isbn);
  }

  async searchByTitle(search: TitleSearch): Promise<BookMatch[]> {
    await this.waitForTurn();

    return this.provider.searchByTitle(search);
  }

  async findBook(source: BookSource): Promise<Nullish<FoundBook>> {
    await this.waitForTurn();

    return this.provider.findBook(source);
  }

  async findEditions(book: FoundBook): Promise<FoundEdition[]> {
    await this.waitForTurn();

    return this.provider.findEditions(book);
  }

  async findBookInformation(source: BookSource): Promise<Nullish<FoundBookInformation>> {
    await this.waitForTurn();

    return this.provider.findBookInformation(source);
  }

  async findEditionInformation(isbn: Isbn): Promise<Nullish<FoundEditionInformation>> {
    await this.waitForTurn();

    return this.provider.findEditionInformation(isbn);
  }

  private waitForTurn(): Promise<void> {
    return this.limiter.waitForTurn();
  }
}
