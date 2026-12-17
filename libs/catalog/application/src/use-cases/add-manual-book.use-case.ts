import { type UnitOfWork, UseCase } from '@owned/domain-driven-design-application';
import { BookId, UserId } from '@owned/shared-kernel';

import { EditionAlreadyKnownException } from '../exceptions/edition-already-known.exception';
import { createManualBook, type ManualBookInput } from '../inputs/manual-book-input';
import type { CatalogRepository } from '../ports/catalog.repository';

export interface AddManualBookInput extends ManualBookInput {
  userId: string;
  isShared: boolean;
}

export class AddManualBookUseCase extends UseCase<AddManualBookInput, { id: string }> {
  constructor(
    private readonly catalog: CatalogRepository,
    private readonly uow: UnitOfWork,
  ) {
    super();
  }

  async execute({ isShared, ...input }: AddManualBookInput): Promise<{ id: string }> {
    const userId = UserId.fromString(input.userId);
    const manual = createManualBook(BookId.generate(), input);
    const { book, edition } = manual;

    await this.uow.run(async () => {
      if (edition && (await this.catalog.findByIsbn(edition.isbn, userId))) {
        throw new EditionAlreadyKnownException(edition.isbn);
      }

      await this.catalog.addManualBook(manual, isShared ? undefined : userId);
    });

    return { id: book.id.toPrimitives() };
  }
}
