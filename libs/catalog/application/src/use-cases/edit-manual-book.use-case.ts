import { type UnitOfWork, UseCase } from '@owned/domain-driven-design-application';
import { BookId, UserId } from '@owned/shared-kernel';

import { EditionAlreadyKnownException } from '../exceptions/edition-already-known.exception';
import { createManualBook, type ManualBookInput } from '../inputs/manual-book-input';
import type { BookUsage } from '../ports/book-usage';
import type { CatalogRepository } from '../ports/catalog.repository';
import { findEditableBook } from '../services/manual-book-editor';

export interface EditManualBookInput extends ManualBookInput {
  id: string;
  userId: string;
  canShare: boolean;
}

export class EditManualBookUseCase extends UseCase<EditManualBookInput> {
  constructor(
    private readonly catalog: CatalogRepository,
    private readonly usage: BookUsage,
    private readonly uow: UnitOfWork,
  ) {
    super();
  }

  async execute({ canShare, ...input }: EditManualBookInput): Promise<void> {
    const id = BookId.fromString(input.id);
    const userId = UserId.fromString(input.userId);
    const manual = createManualBook(id, input);
    const { edition } = manual;

    await this.uow.run(async () => {
      const { ownerId } = await findEditableBook(this.catalog, id, { userId, canShare });
      const known = edition && (await this.catalog.findByIsbn(edition.isbn, userId));

      if (edition && known && !known.book.id.isEqualTo(id)) {
        throw new EditionAlreadyKnownException(edition.isbn);
      }

      await this.usage.setEdition(id, undefined);
      await this.catalog.replaceManualBook(manual, ownerId);
      await this.usage.setEdition(id, edition?.isbn);
    });
  }
}
