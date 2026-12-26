import {
  NotFoundException,
  UnavailableException,
  UseCase,
} from '@owned/domain-driven-design-application';
import { BookId, UserId } from '@owned/shared-kernel';

import type { CatalogRepository } from '../ports/catalog.repository';
import type { EditionsFetcher } from '../services/editions-fetcher';
import { type EditionOption, toEditionOptions } from '../views/edition-option';

export interface ListEditionsInput {
  bookId: string;
  userId: string;
  language: string;
}

export class ListEditionsUseCase extends UseCase<ListEditionsInput, EditionOption[]> {
  constructor(
    private readonly catalog: CatalogRepository,
    private readonly editions: EditionsFetcher,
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

    for (const { source, editionsFetchedAt } of await this.catalog.findSources(id)) {
      if (this.editions.isUpToDate(editionsFetchedAt)) {
        continue;
      }

      try {
        await this.editions.fetch(book, source);
      } catch (error) {
        if (!(error instanceof UnavailableException && editionsFetchedAt)) {
          throw error;
        }
      }
    }

    return toEditionOptions(await this.catalog.findEditions(id, reader), language);
  }
}
