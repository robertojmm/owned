import { Query } from '@owned/domain-driven-design-application';

import type { CatalogCuration } from '../ports/catalog-curation';
import type { CatalogSuggestions, StoredSuggestion } from '../ports/catalog-suggestions';
import { type CurrentValues, currentValuesOf, isStale } from '../services/suggestion-changes';
import type { PageView } from '../views/admin-views';
import type { SuggestionView } from '../views/suggestion-views';

export const SUGGESTIONS_PER_PAGE = 20;

export class ListSuggestionsQuery extends Query<{ page?: number }, PageView<SuggestionView>> {
  constructor(
    private readonly suggestions: CatalogSuggestions,
    private readonly catalog: CatalogCuration,
  ) {
    super();
  }

  async execute({ page = 1 }: { page?: number }): Promise<PageView<SuggestionView>> {
    const { rows, total } = await this.suggestions.pending({
      offset: (page - 1) * SUGGESTIONS_PER_PAGE,
      limit: SUGGESTIONS_PER_PAGE,
    });
    const items: SuggestionView[] = [];

    for (const suggestion of rows) {
      items.push(toView(suggestion, await this.currentOf(suggestion)));
    }

    return { items, total, page, pageSize: SUGGESTIONS_PER_PAGE };
  }

  private async currentOf({ bookId, isbn }: StoredSuggestion): Promise<CurrentValues | undefined> {
    const detail = await this.catalog.find(bookId);

    try {
      return detail && currentValuesOf(detail, isbn);
    } catch {
      return undefined;
    }
  }
}

function toView(suggestion: StoredSuggestion, current: CurrentValues | undefined): SuggestionView {
  const { id, username, bookId, bookTitle, isbn, comment, createdAt, changes, before } = suggestion;

  return {
    id,
    username,
    bookId,
    bookTitle,
    ...(isbn && { isbn }),
    ...(comment && { comment }),
    createdAt: createdAt.toISOString(),
    isStale: !current || isStale(current, changes, before),
    ...(changes.book && current && { book: { current: current.book, proposed: changes.book } }),
    ...(changes.edition &&
      current?.edition && { edition: { current: current.edition, proposed: changes.edition } }),
  };
}
