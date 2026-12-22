import {
  type BookMatch,
  type BookSource,
  type FoundBook,
  type FoundBookInformation,
  type FoundEdition,
  type FoundEditionInformation,
  MetadataProvider,
  MetadataProviderBusyException,
  type TitleSearch,
} from '@owned/catalog-application';
import type { Nullish } from '@owned/custom-types';
import type { Isbn } from '@owned/shared-kernel';
import type { TemporaryStore } from '@owned/temporary-store';

import { SYSTEM_TIMER, type Timer } from './timer';

const ONE_SECOND_IN_MS = 1_000;
const MAX_WAIT_IN_MS = 3_000;
const TURN_TTL_IN_SECONDS = 10;

export class RateLimitMetadataProviderDecorator extends MetadataProvider {
  constructor(
    private readonly name: string,
    private readonly provider: MetadataProvider,
    private readonly store: TemporaryStore,
    private readonly timer: Timer = SYSTEM_TIMER,
  ) {
    super();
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

  private async waitForTurn(): Promise<void> {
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
