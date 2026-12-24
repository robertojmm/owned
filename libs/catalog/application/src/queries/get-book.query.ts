import { NotFoundException, Query } from '@owned/domain-driven-design-application';
import { BookId, UserId } from '@owned/shared-kernel';

import type { CatalogRepository } from '../ports/catalog.repository';
import { canEdit } from '../services/manual-book-editor';
import { type BookView, toBookView } from '../views/book-view';

export interface GetBookInput {
  id: string;
  userId: string;
  canShare: boolean;
}

export class GetBookQuery extends Query<GetBookInput, BookView> {
  constructor(private readonly catalog: CatalogRepository) {
    super();
  }

  async execute({ canShare, ...input }: GetBookInput): Promise<BookView> {
    const id = BookId.fromString(input.id);
    const userId = UserId.fromString(input.userId);
    const book = await this.catalog.findBook(id, userId);

    if (!book) {
      throw new NotFoundException('Book', input.id);
    }

    const manual = await this.catalog.findManualBook(id);

    return toBookView(book, {
      isManual: manual !== undefined,
      isEditable: canEdit({ userId, canShare }, manual),
      isCommon: !manual?.ownerId,
    });
  }
}
