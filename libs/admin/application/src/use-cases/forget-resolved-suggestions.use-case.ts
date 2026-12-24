import { type Clock, UseCase } from '@owned/domain-driven-design-application';

import type { CatalogSuggestions } from '../ports/catalog-suggestions';

export const RESOLVED_SUGGESTIONS_KEPT_DAYS = 90;
const ONE_DAY_IN_MS = 24 * 60 * 60 * 1000;

export class ForgetResolvedSuggestionsUseCase extends UseCase<void, number> {
  constructor(
    private readonly suggestions: CatalogSuggestions,
    private readonly clock: Clock,
  ) {
    super();
  }

  execute(): Promise<number> {
    return this.suggestions.forgetResolvedBefore(
      new Date(this.clock.now().getTime() - RESOLVED_SUGGESTIONS_KEPT_DAYS * ONE_DAY_IN_MS),
    );
  }
}
