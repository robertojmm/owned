import { type Clock, UseCase } from '@owned/domain-driven-design-application';
import type { Notifier } from '@owned/notifications-application';

import { SuggestionNotFoundException } from '../exceptions/suggestion-not-found.exception';
import type { AdminLog } from '../ports/admin-log';
import type { CatalogSuggestions } from '../ports/catalog-suggestions';
import { type Actor, cleanReason } from '../services/manageable-reader';

export interface RejectSuggestionInput extends Actor {
  suggestionId: string;
  reason?: string | null;
}

export class RejectSuggestionUseCase extends UseCase<RejectSuggestionInput, void> {
  constructor(
    private readonly suggestions: CatalogSuggestions,
    private readonly log: AdminLog,
    private readonly notifier: Notifier,
    private readonly clock: Clock,
  ) {
    super();
  }

  async execute({
    adminId,
    adminName,
    suggestionId,
    reason,
  }: RejectSuggestionInput): Promise<void> {
    const suggestion = await this.suggestions.findPending(suggestionId);

    if (!suggestion) {
      throw new SuggestionNotFoundException(suggestionId);
    }

    const why = cleanReason(reason);
    await this.suggestions.resolve(suggestionId, {
      outcome: 'rejected',
      reason: why,
      reviewerId: adminId,
      at: this.clock.now(),
    });
    await this.log.record({
      adminId,
      adminName,
      action: 'reject-suggestion',
      targetName: suggestion.bookTitle,
      detail: why ? `${suggestion.username}: ${why}` : suggestion.username,
    });
    await this.notifier.suggestionAnswered({
      authorId: suggestion.userId,
      bookId: suggestion.bookId,
      suggestionId,
      outcome: 'rejected',
      isShare: suggestion.kind === 'share',
      ...(why && { reason: why }),
    });
  }
}
