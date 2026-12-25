import { UseCase } from '@owned/domain-driven-design-application';

import { CatalogBookNotFoundException } from '../exceptions/catalog-book-not-found.exception';
import type { AdminLog } from '../ports/admin-log';
import type { CatalogCuration } from '../ports/catalog-curation';
import type { CatalogRefresher, RefreshedBook } from '../ports/catalog-refresher';
import type { Actor } from '../services/manageable-reader';

export interface RefreshBookInput extends Actor {
  bookId: string;
}

export class RefreshBookUseCase extends UseCase<RefreshBookInput, RefreshedBook> {
  constructor(
    private readonly catalog: CatalogCuration,
    private readonly refresher: CatalogRefresher,
    private readonly log: AdminLog,
  ) {
    super();
  }

  async execute({ adminId, adminName, bookId }: RefreshBookInput): Promise<RefreshedBook> {
    const book = await this.catalog.find(bookId);

    if (!book?.isFromOpenLibrary) {
      throw new CatalogBookNotFoundException(bookId);
    }

    const refreshed = await this.refresher.refreshBook(bookId, adminId);

    await this.log.record({
      adminId,
      adminName,
      action: 'refresh-book',
      targetName: book.title,
      detail: null,
    });

    return refreshed;
  }
}
