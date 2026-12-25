import { UseCase } from '@owned/domain-driven-design-application';
import type { Notifier } from '@owned/notifications-application';

import { AlreadyInCommonCatalogException } from '../exceptions/already-in-common-catalog.exception';
import { PrivateBookNotFoundException } from '../exceptions/private-book-not-found.exception';
import { TooManySuggestionsException } from '../exceptions/too-many-suggestions.exception';
import type { CatalogCuration } from '../ports/catalog-curation';
import type { CatalogSuggestions } from '../ports/catalog-suggestions';
import { cleanReason } from '../services/manageable-reader';
import { MAX_PENDING_SUGGESTIONS } from './suggest-change.use-case';

export interface ProposeBookInput {
  userId: string;
  bookId: string;
  comment?: string | null;
}

export class ProposeBookUseCase extends UseCase<ProposeBookInput, { id: string }> {
  constructor(
    private readonly suggestions: CatalogSuggestions,
    private readonly catalog: CatalogCuration,
    private readonly notifier: Notifier,
  ) {
    super();
  }

  async execute({ userId, bookId, comment }: ProposeBookInput): Promise<{ id: string }> {
    const book = await this.catalog.findPrivate(bookId, userId);

    if (!book) {
      throw new PrivateBookNotFoundException(bookId);
    }

    const common = await this.catalog.findCommonEditions(book.editions.map(({ isbn }) => isbn));

    if (common.length > 0) {
      throw new AlreadyInCommonCatalogException(common.map(({ isbn }) => isbn));
    }

    const isReplacing = await this.suggestions.hasPending(userId, bookId);

    if (
      !isReplacing &&
      (await this.suggestions.countPendingBy(userId)) >= MAX_PENDING_SUGGESTIONS
    ) {
      throw new TooManySuggestionsException(MAX_PENDING_SUGGESTIONS);
    }

    const id = await this.suggestions.save({
      kind: 'share',
      userId,
      bookId,
      changes: {},
      before: {},
      comment: cleanReason(comment),
    });
    await this.notifier.suggestionMade();

    return { id };
  }
}
