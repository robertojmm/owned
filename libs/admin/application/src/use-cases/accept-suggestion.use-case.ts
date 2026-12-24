import { type Clock, UseCase } from '@owned/domain-driven-design-application';
import type { Notifier } from '@owned/notifications-application';

import { CatalogBookNotFoundException } from '../exceptions/catalog-book-not-found.exception';
import { SuggestionNotFoundException } from '../exceptions/suggestion-not-found.exception';
import type { AdminLog } from '../ports/admin-log';
import type { CatalogCuration } from '../ports/catalog-curation';
import type { CatalogSuggestions } from '../ports/catalog-suggestions';
import {
  type BookCorrectionInput,
  type EditionCorrectionInput,
  toBookCorrection,
  toEditionCorrection,
} from '../services/corrections';
import type { Actor } from '../services/manageable-reader';
import { applyChanges, changesBetween, currentValuesOf } from '../services/suggestion-changes';

export interface AcceptSuggestionInput extends Actor {
  suggestionId: string;
  book?: BookCorrectionInput;
  edition?: EditionCorrectionInput;
}

export class AcceptSuggestionUseCase extends UseCase<AcceptSuggestionInput, void> {
  constructor(
    private readonly suggestions: CatalogSuggestions,
    private readonly catalog: CatalogCuration,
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
    ...edited
  }: AcceptSuggestionInput): Promise<void> {
    const suggestion = await this.suggestions.findPending(suggestionId);

    if (!suggestion) {
      throw new SuggestionNotFoundException(suggestionId);
    }

    const detail = await this.catalog.find(suggestion.bookId);

    if (!detail) {
      throw new CatalogBookNotFoundException(suggestion.bookId);
    }

    const current = currentValuesOf(detail, suggestion.isbn);
    const { book: bookChanges, edition: editionChanges } = suggestion.changes;
    const proposedBook = bookChanges && applyChanges(current.book, bookChanges);
    const proposedEdition =
      editionChanges && current.edition && applyChanges(current.edition, editionChanges);
    const book = bookChanges && (edited.book ? toBookCorrection(edited.book) : proposedBook);
    const edition =
      editionChanges && (edited.edition ? toEditionCorrection(edited.edition) : proposedEdition);
    const isEdited =
      (book !== undefined &&
        proposedBook !== undefined &&
        Object.keys(changesBetween(proposedBook, book)).length > 0) ||
      (edition !== undefined &&
        proposedEdition !== undefined &&
        Object.keys(changesBetween(proposedEdition, edition)).length > 0);

    if (book) {
      await this.catalog.correctBook(suggestion.bookId, book);
    }
    if (edition && suggestion.isbn) {
      await this.catalog.correctEdition(suggestion.isbn, edition);
    }

    const outcome = isEdited ? 'edited' : 'accepted';
    await this.suggestions.resolve(suggestionId, {
      outcome,
      reason: null,
      reviewerId: adminId,
      at: this.clock.now(),
    });
    await this.log.record({
      adminId,
      adminName,
      action: 'accept-suggestion',
      targetName: book?.title ?? suggestion.bookTitle,
      detail: suggestion.isbn
        ? `${suggestion.username} · ISBN ${suggestion.isbn}`
        : suggestion.username,
    });
    await this.notifier.suggestionAnswered({
      authorId: suggestion.userId,
      bookId: suggestion.bookId,
      suggestionId,
      outcome,
    });
  }
}
