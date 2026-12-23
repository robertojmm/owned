import { Query } from '@owned/domain-driven-design-application';

import type { CatalogCuration } from '../ports/catalog-curation';
import type { CatalogBookView, PageView } from '../views/admin-views';

export const CATALOG_BOOKS_PER_PAGE = 20;

export interface SearchCatalogInput {
  search?: string;
  page?: number;
}

export class SearchCatalogQuery extends Query<SearchCatalogInput, PageView<CatalogBookView>> {
  constructor(private readonly catalog: CatalogCuration) {
    super();
  }

  async execute({ search = '', page = 1 }: SearchCatalogInput): Promise<PageView<CatalogBookView>> {
    const { rows, total } = await this.catalog.search(search.trim().toLowerCase(), {
      offset: (page - 1) * CATALOG_BOOKS_PER_PAGE,
      limit: CATALOG_BOOKS_PER_PAGE,
    });

    return { items: rows, total, page, pageSize: CATALOG_BOOKS_PER_PAGE };
  }
}
