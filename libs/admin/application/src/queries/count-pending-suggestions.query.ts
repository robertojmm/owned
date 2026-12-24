import { Query } from '@owned/domain-driven-design-application';

import type { CatalogSuggestions } from '../ports/catalog-suggestions';

export class CountPendingSuggestionsQuery extends Query<void, number> {
  constructor(private readonly suggestions: CatalogSuggestions) {
    super();
  }

  execute(): Promise<number> {
    return this.suggestions.countPending();
  }
}
