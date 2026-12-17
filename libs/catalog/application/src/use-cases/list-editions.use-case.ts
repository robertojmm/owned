import { type Book, Edition } from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';
import {
  type Clock,
  NotFoundException,
  UnavailableException,
  type UnitOfWork,
  UseCase,
} from '@owned/domain-driven-design-application';
import { BookId, UserId } from '@owned/shared-kernel';

import type { CatalogRepository, SourceState } from '../ports/catalog.repository';
import type { MetadataProvider } from '../ports/metadata-provider';
import { type EditionOption, toEditionOptions } from '../views/edition-option';

const DAYS_UP_TO_DATE = 30;
const ONE_DAY_IN_MS = 24 * 60 * 60 * 1000;

export interface ListEditionsInput {
  bookId: string;
  userId: string;
  language: string;
}

export class ListEditionsUseCase extends UseCase<ListEditionsInput, EditionOption[]> {
  constructor(
    private readonly catalog: CatalogRepository,
    private readonly provider: MetadataProvider,
    private readonly uow: UnitOfWork,
    private readonly clock: Clock,
  ) {
    super();
  }

  async execute({ bookId, userId, language }: ListEditionsInput): Promise<EditionOption[]> {
    const id = BookId.fromString(bookId);
    const reader = UserId.fromString(userId);
    const book = await this.catalog.findBook(id, reader);

    if (!book) {
      throw new NotFoundException('Book', bookId);
    }

    for (const state of await this.catalog.findSources(id)) {
      if (!this.isUpToDate(state.editionsFetchedAt)) {
        await this.fetchEditions(book, state);
      }
    }

    return toEditionOptions(await this.catalog.findEditions(id, reader), language);
  }

  private async fetchEditions(
    book: Book,
    { source, editionsFetchedAt }: SourceState,
  ): Promise<void> {
    try {
      const found = await this.provider.findEditions({
        source,
        title: book.title,
        authors: book.authors,
      });
      const editions = found.map(({ isbn, details }) => new Edition(isbn, book.id, details));

      await this.uow.run(() => this.catalog.addEditions(source, editions, this.clock.now()));
    } catch (error) {
      if (!(error instanceof UnavailableException && editionsFetchedAt)) {
        throw error;
      }
    }
  }

  private isUpToDate(fetchedAt: Nullish<Date>): boolean {
    const age = fetchedAt
      ? this.clock.now().getTime() - fetchedAt.getTime()
      : Number.POSITIVE_INFINITY;

    return age < DAYS_UP_TO_DATE * ONE_DAY_IN_MS;
  }
}
