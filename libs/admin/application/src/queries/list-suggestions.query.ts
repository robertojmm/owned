import { Query } from '@owned/domain-driven-design-application';

import type { CatalogCuration } from '../ports/catalog-curation';
import type { CatalogSuggestions, StoredSuggestion } from '../ports/catalog-suggestions';
import {
  type CurrentValues,
  currentValuesOf,
  editionValuesOf,
  isStale,
} from '../services/suggestion-changes';
import type { PageView } from '../views/admin-views';
import type { SuggestionView } from '../views/suggestion-views';

export const SUGGESTIONS_PER_PAGE = 20;
const MAX_DUPLICATES = 5;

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
      items.push(
        suggestion.kind === 'share'
          ? await this.proposalOf(suggestion)
          : toView(suggestion, await this.currentOf(suggestion)),
      );
    }

    return { items, total, page, pageSize: SUGGESTIONS_PER_PAGE };
  }

  private async proposalOf(suggestion: StoredSuggestion): Promise<SuggestionView> {
    const { id, username, bookId, bookTitle, comment, createdAt, userId } = suggestion;
    const detail = await this.catalog.findPrivate(bookId, userId);
    const title = detail?.title ?? bookTitle;
    const searches = [title, ...(detail?.authors.slice(0, 1) ?? [])].map(search =>
      search.trim().toLowerCase(),
    );
    const duplicates = new Map<string, { bookId: string; title: string; authors: string[] }>();

    for (const search of searches) {
      const { rows } = await this.catalog.search(search, undefined, {
        offset: 0,
        limit: MAX_DUPLICATES,
      });

      for (const row of rows) {
        duplicates.set(row.bookId, { bookId: row.bookId, title: row.title, authors: row.authors });
      }
    }

    return {
      id,
      kind: 'share',
      username,
      bookId,
      bookTitle: title,
      ...(comment && { comment }),
      createdAt: createdAt.toISOString(),
      isStale: false,
      ...(detail && {
        book: { current: { title: detail.title, authors: detail.authors }, proposed: {} },
        editions: detail.editions.map(edition => ({
          isbn: edition.isbn,
          ...editionValuesOf(edition),
        })),
      }),
      duplicates: [...duplicates.values()].slice(0, MAX_DUPLICATES),
    };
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
  const { id, kind, username, bookId, bookTitle, isbn, comment, createdAt, changes, before } =
    suggestion;

  return {
    id,
    kind,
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
