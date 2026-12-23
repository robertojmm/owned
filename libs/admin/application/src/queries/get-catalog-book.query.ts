import { Query } from '@owned/domain-driven-design-application';

import { CatalogBookNotFoundException } from '../exceptions/catalog-book-not-found.exception';
import type { CatalogCuration } from '../ports/catalog-curation';
import type { CatalogBookDetailView } from '../views/admin-views';

export class GetCatalogBookQuery extends Query<{ bookId: string }, CatalogBookDetailView> {
  constructor(private readonly catalog: CatalogCuration) {
    super();
  }

  async execute({ bookId }: { bookId: string }): Promise<CatalogBookDetailView> {
    const book = await this.catalog.find(bookId);

    if (!book) {
      throw new CatalogBookNotFoundException(bookId);
    }

    return {
      ...book,
      editions: book.editions.map(
        ({ subtitle, publisher, publishedYear, language, coverUrl, ...edition }) => ({
          ...edition,
          subtitle: subtitle ?? undefined,
          publisher: publisher ?? undefined,
          publishedYear: publishedYear ?? undefined,
          language: language ?? undefined,
          coverUrl: coverUrl ?? undefined,
        }),
      ),
    };
  }
}
