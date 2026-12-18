import { Query, UnavailableException } from '@owned/domain-driven-design-application';
import { UserId } from '@owned/shared-kernel';

import type { CatalogRepository } from '../ports/catalog.repository';
import type { BookMatch, MetadataProvider, TitleSearch } from '../ports/metadata-provider';
import { type BookResult, toManualBookResult, toProviderBookResult } from '../views/book-result';

export interface SearchBooksInput extends TitleSearch {
  userId: string;
}

export class SearchBooksQuery extends Query<SearchBooksInput, BookResult[]> {
  constructor(
    private readonly catalog: CatalogRepository,
    private readonly provider: MetadataProvider,
  ) {
    super();
  }

  async execute({ userId, ...search }: SearchBooksInput): Promise<BookResult[]> {
    const manualBooks = await this.catalog.searchManualBooks(
      search.text,
      UserId.fromString(userId),
    );
    const matches = await this.askProvider(search, manualBooks.length > 0);
    const knownBooks = await this.catalog.findKnownBooks(matches.map(({ book }) => book.source));

    return [
      ...manualBooks.map(toManualBookResult),
      ...matches.map(match => toProviderBookResult(match, knownBooks)),
    ];
  }

  private async askProvider(search: TitleSearch, canFail: boolean): Promise<BookMatch[]> {
    try {
      return await this.provider.searchByTitle(search);
    } catch (error) {
      if (canFail && error instanceof UnavailableException) {
        return [];
      }

      throw error;
    }
  }
}
