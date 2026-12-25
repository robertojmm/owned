import { UseCase } from '@owned/domain-driven-design-application';
import type { Notifier } from '@owned/notifications-application';

import { CatalogBookNotFoundException } from '../exceptions/catalog-book-not-found.exception';
import { NoChangesSuggestedException } from '../exceptions/no-changes-suggested.exception';
import { TooManySuggestionsException } from '../exceptions/too-many-suggestions.exception';
import type { CatalogCuration } from '../ports/catalog-curation';
import type { CatalogSuggestions, SuggestedChanges } from '../ports/catalog-suggestions';
import {
  type BookCorrectionInput,
  type EditionCorrectionInput,
  toBookCorrection,
  toEditionCorrection,
} from '../services/corrections';
import { cleanReason } from '../services/manageable-reader';
import { changesBetween, currentValuesOf, hasChanges } from '../services/suggestion-changes';

export const MAX_PENDING_SUGGESTIONS = 20;

export interface SuggestChangeInput {
  userId: string;
  bookId: string;
  isbn?: string;
  book?: BookCorrectionInput;
  edition?: EditionCorrectionInput;
  comment?: string | null;
}

export class SuggestChangeUseCase extends UseCase<SuggestChangeInput, { id: string }> {
  constructor(
    private readonly suggestions: CatalogSuggestions,
    private readonly catalog: CatalogCuration,
    private readonly notifier: Notifier,
  ) {
    super();
  }

  async execute({
    userId,
    bookId,
    isbn,
    comment,
    ...input
  }: SuggestChangeInput): Promise<{ id: string }> {
    const detail = await this.catalog.find(bookId);

    if (!detail) {
      throw new CatalogBookNotFoundException(bookId);
    }

    const current = currentValuesOf(detail, isbn);
    const changes: SuggestedChanges = {
      ...(input.book && { book: changesBetween(current.book, toBookCorrection(input.book)) }),
      ...(input.edition &&
        current.edition && {
          edition: changesBetween(current.edition, toEditionCorrection(input.edition)),
        }),
    };

    if (!hasChanges(changes)) {
      throw new NoChangesSuggestedException();
    }

    const isReplacing = await this.suggestions.hasPending(userId, bookId, isbn);

    if (
      !isReplacing &&
      (await this.suggestions.countPendingBy(userId)) >= MAX_PENDING_SUGGESTIONS
    ) {
      throw new TooManySuggestionsException(MAX_PENDING_SUGGESTIONS);
    }

    const id = await this.suggestions.save({
      kind: 'change',
      userId,
      bookId,
      ...(isbn && { isbn }),
      changes: withoutEmpty(changes),
      before: withoutEmpty({
        book: pickKeys(current.book, changes.book),
        edition: current.edition && pickKeys(current.edition, changes.edition),
      }),
      comment: cleanReason(comment),
    });
    await this.notifier.suggestionMade();

    return { id };
  }
}

function pickKeys<Values extends object>(
  values: Values,
  changes?: Partial<Values>,
): Partial<Values> {
  const picked: Partial<Values> = {};

  for (const key of Object.keys(changes ?? {}) as (keyof Values)[]) {
    picked[key] = values[key];
  }

  return picked;
}

function withoutEmpty({ book, edition }: SuggestedChanges): SuggestedChanges {
  return {
    ...(book && Object.keys(book).length > 0 && { book }),
    ...(edition && Object.keys(edition).length > 0 && { edition }),
  };
}
