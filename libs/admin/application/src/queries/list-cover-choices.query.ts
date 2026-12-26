import { Query } from '@owned/domain-driven-design-application';

import { CatalogEditionNotFoundException } from '../exceptions/catalog-edition-not-found.exception';
import type { CatalogCuration, CoverLender } from '../ports/catalog-curation';
import type { CatalogRefresher } from '../ports/catalog-refresher';
import type { CoverChoicesView } from '../views/admin-views';

export interface ListCoverChoicesInput {
  isbn: string;
  adminId: string;
}

export class ListCoverChoicesQuery extends Query<ListCoverChoicesInput, CoverChoicesView> {
  constructor(
    private readonly catalog: CatalogCuration,
    private readonly refresher: CatalogRefresher,
  ) {
    super();
  }

  async execute({ isbn, adminId }: ListCoverChoicesInput): Promise<CoverChoicesView> {
    const edition = await this.catalog.findEdition(isbn);

    if (!edition) {
      throw new CatalogEditionNotFoundException(isbn);
    }

    await this.refresher.listEditions(edition.bookId, adminId);

    const choices = await this.catalog.findCoverChoices(isbn);

    if (!choices) {
      throw new CatalogEditionNotFoundException(isbn);
    }

    return {
      coverUrl: choices.coverUrl ?? undefined,
      isCoverChosen: choices.isCoverChosen,
      lenders: sortLenders(choices.lenders, choices.language).map(
        ({ publisher, publishedYear, language, ...lender }) => ({
          ...lender,
          publisher: publisher ?? undefined,
          publishedYear: publishedYear ?? undefined,
          language: language ?? undefined,
        }),
      ),
    };
  }
}

function sortLenders(lenders: readonly CoverLender[], language: string | null): CoverLender[] {
  const seen = new Set<string>();

  return [...lenders]
    .sort(
      (a, b) =>
        Number(b.language === language) - Number(a.language === language) ||
        (b.publishedYear ?? 0) - (a.publishedYear ?? 0) ||
        a.isbn.localeCompare(b.isbn),
    )
    .filter(({ coverUrl }) => !seen.has(coverUrl) && seen.add(coverUrl));
}
