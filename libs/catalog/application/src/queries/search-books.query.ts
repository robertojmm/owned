import { Query } from '@owned/domain-driven-design-application';

import type { BookMatch, MetadataProvider, TitleSearch } from '../ports/metadata-provider';

export class SearchBooksQuery extends Query<TitleSearch, BookMatch[]> {
  constructor(private readonly provider: MetadataProvider) {
    super();
  }

  execute(search: TitleSearch): Promise<BookMatch[]> {
    return this.provider.searchByTitle(search);
  }
}
