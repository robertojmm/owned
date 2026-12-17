import { type UnitOfWork, UseCase } from '@owned/domain-driven-design-application';
import { BookId, UserId } from '@owned/shared-kernel';

import { BookInUseException } from '../exceptions/book-in-use.exception';
import type { BookUsage } from '../ports/book-usage';
import type { CatalogRepository } from '../ports/catalog.repository';
import { findEditableBook } from '../services/manual-book-editor';

export interface RemoveManualBookInput {
  id: string;
  userId: string;
  canShare: boolean;
}

export class RemoveManualBookUseCase extends UseCase<RemoveManualBookInput> {
  constructor(
    private readonly catalog: CatalogRepository,
    private readonly usage: BookUsage,
    private readonly uow: UnitOfWork,
  ) {
    super();
  }

  async execute(input: RemoveManualBookInput): Promise<void> {
    const id = BookId.fromString(input.id);
    const userId = UserId.fromString(input.userId);

    await this.uow.run(async () => {
      await findEditableBook(this.catalog, id, { userId, canShare: input.canShare });

      if (await this.usage.isUsedByOthers(id, userId)) {
        throw new BookInUseException(id);
      }

      await this.usage.remove(id);
      await this.catalog.removeManualBook(id);
    });
  }
}
