import { UseCase } from '@owned/domain-driven-design-application';

import { SuggestionNotFoundException } from '../exceptions/suggestion-not-found.exception';
import type { CatalogSuggestions } from '../ports/catalog-suggestions';

export interface WithdrawSuggestionInput {
  userId: string;
  suggestionId: string;
}

export class WithdrawSuggestionUseCase extends UseCase<WithdrawSuggestionInput, void> {
  constructor(private readonly suggestions: CatalogSuggestions) {
    super();
  }

  async execute({ userId, suggestionId }: WithdrawSuggestionInput): Promise<void> {
    if (!(await this.suggestions.withdraw(suggestionId, userId))) {
      throw new SuggestionNotFoundException(suggestionId);
    }
  }
}
