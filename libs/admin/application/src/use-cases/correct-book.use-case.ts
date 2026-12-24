import { UseCase } from '@owned/domain-driven-design-application';

import { CatalogBookNotFoundException } from '../exceptions/catalog-book-not-found.exception';
import type { AdminLog } from '../ports/admin-log';
import type { CatalogCuration } from '../ports/catalog-curation';
import { toBookCorrection } from '../services/corrections';
import type { Actor } from '../services/manageable-reader';

export interface CorrectBookInput extends Actor {
  bookId: string;
  title: string;
  authors: readonly string[];
}

export class CorrectBookUseCase extends UseCase<CorrectBookInput, void> {
  constructor(
    private readonly catalog: CatalogCuration,
    private readonly log: AdminLog,
  ) {
    super();
  }

  async execute({ adminId, adminName, bookId, ...input }: CorrectBookInput): Promise<void> {
    const { title, authors } = toBookCorrection(input);
    const book = await this.catalog.find(bookId);

    if (!book) {
      throw new CatalogBookNotFoundException(bookId);
    }

    await this.catalog.correctBook(bookId, { title, authors });
    await this.log.record({
      adminId,
      adminName,
      action: 'correct-book',
      targetName: title,
      detail: book.title === title ? null : book.title,
    });
  }
}
