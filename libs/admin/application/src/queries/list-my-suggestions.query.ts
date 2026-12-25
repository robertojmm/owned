import { Query } from '@owned/domain-driven-design-application';

import type { CatalogSuggestions } from '../ports/catalog-suggestions';
import type { MySuggestionView } from '../views/suggestion-views';

export interface ListMySuggestionsInput {
  userId: string;
  bookId: string;
}

export class ListMySuggestionsQuery extends Query<ListMySuggestionsInput, MySuggestionView[]> {
  constructor(private readonly suggestions: CatalogSuggestions) {
    super();
  }

  async execute({ userId, bookId }: ListMySuggestionsInput): Promise<MySuggestionView[]> {
    const pending = await this.suggestions.pendingOf(userId, bookId);

    return pending.map(({ id, kind, isbn, changes, comment, createdAt }) => ({
      id,
      kind,
      ...(isbn && { isbn }),
      changes,
      ...(comment && { comment }),
      createdAt: createdAt.toISOString(),
    }));
  }
}
