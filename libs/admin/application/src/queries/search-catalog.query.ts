import { Query } from '@owned/domain-driven-design-application';

import type { CatalogCuration, CoverFilter } from '../ports/catalog-curation';
import type { CatalogBookView, PageView } from '../views/admin-views';

export const CATALOG_BOOKS_PER_PAGE = 20;

export interface SearchCatalogInput {
  search?: string;
  cover?: CoverFilter;
  page?: number;
}

export class SearchCatalogQuery extends Query<SearchCatalogInput, PageView<CatalogBookView>> {
  constructor(private readonly catalog: CatalogCuration) {
    super();
  }

  async execute({
    search = '',
    cover,
    page = 1,
  }: SearchCatalogInput): Promise<PageView<CatalogBookView>> {
    const { rows, total } = await this.catalog.search(search.trim().toLowerCase(), cover, {
      offset: (page - 1) * CATALOG_BOOKS_PER_PAGE,
      limit: CATALOG_BOOKS_PER_PAGE,
    });

    return { items: rows, total, page, pageSize: CATALOG_BOOKS_PER_PAGE };
  }
}
