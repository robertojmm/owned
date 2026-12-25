import { type Clock, UseCase } from '@owned/domain-driven-design-application';
import type { Notifier } from '@owned/notifications-application';

import { AlreadyInCommonCatalogException } from '../exceptions/already-in-common-catalog.exception';
import { CatalogBookNotFoundException } from '../exceptions/catalog-book-not-found.exception';
import { PrivateBookNotFoundException } from '../exceptions/private-book-not-found.exception';
import { SuggestionNotFoundException } from '../exceptions/suggestion-not-found.exception';
import type { AdminLog } from '../ports/admin-log';
import type { CatalogCuration, EditionFix } from '../ports/catalog-curation';
import type { CatalogSuggestions, StoredSuggestion } from '../ports/catalog-suggestions';
import {
  type BookCorrectionInput,
  type EditionCorrectionInput,
  toBookCorrection,
  toEditionCorrection,
} from '../services/corrections';
import type { Actor } from '../services/manageable-reader';
import {
  applyChanges,
  changesBetween,
  currentValuesOf,
  differsFrom,
  editionValuesOf,
} from '../services/suggestion-changes';

export interface AcceptSuggestionInput extends Actor {
  suggestionId: string;
  book?: BookCorrectionInput;
  edition?: EditionCorrectionInput;
  editions?: (EditionCorrectionInput & { isbn: string })[];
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
    if (suggestion.kind === 'share') {
      return this.acceptShare({ adminId, adminName }, suggestion, edited);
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

  private async acceptShare(
    { adminId, adminName }: Actor,
    suggestion: StoredSuggestion,
    edited: Pick<AcceptSuggestionInput, 'book' | 'editions'>,
  ): Promise<void> {
    const { id, bookId, userId } = suggestion;
    const detail = await this.catalog.findPrivate(bookId, userId);

    if (!detail) {
      throw new PrivateBookNotFoundException(bookId);
    }

    const common = await this.catalog.findCommonEditions(detail.editions.map(({ isbn }) => isbn));

    if (common.length > 0) {
      throw new AlreadyInCommonCatalogException(common.map(({ isbn }) => isbn));
    }

    const corrected = edited.book && toBookCorrection(edited.book);
    const book =
      corrected && differsFrom({ title: detail.title, authors: detail.authors }, corrected)
        ? corrected
        : undefined;
    const editions = (edited.editions ?? []).flatMap((fix): EditionFix[] => {
      const current = detail.editions.find(edition => edition.isbn === fix.isbn);
      const correction = current && toEditionCorrection(fix);

      return current && correction && differsFrom(editionValuesOf(current), correction)
        ? [{ ...correction, isbn: fix.isbn }]
        : [];
    });

    await this.catalog.share(bookId, userId, { ...(book && { book }), editions });

    const outcome = book || editions.length > 0 ? 'edited' : 'accepted';
    await this.suggestions.resolve(id, {
      outcome,
      reason: null,
      reviewerId: adminId,
      at: this.clock.now(),
    });
    await this.log.record({
      adminId,
      adminName,
      action: 'share-book',
      targetName: book?.title ?? detail.title,
      detail: suggestion.username,
    });
    await this.notifier.suggestionAnswered({
      authorId: userId,
      bookId,
      suggestionId: id,
      outcome,
      isShare: true,
    });
  }
}
