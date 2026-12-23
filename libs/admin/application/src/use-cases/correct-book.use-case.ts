import { cleanText } from '@owned/catalog-domain';
import { UseCase } from '@owned/domain-driven-design-application';

import { CatalogBookNotFoundException } from '../exceptions/catalog-book-not-found.exception';
import { InvalidCorrectionException } from '../exceptions/invalid-correction.exception';
import type { AdminLog } from '../ports/admin-log';
import type { CatalogCuration } from '../ports/catalog-curation';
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
    const title = cleanText(input.title);
    const authors = [...new Set(input.authors.flatMap(author => cleanText(author) ?? []))];

    if (!title || authors.length === 0) {
      throw new InvalidCorrectionException();
    }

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
