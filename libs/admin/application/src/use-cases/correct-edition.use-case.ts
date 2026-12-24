import { UseCase } from '@owned/domain-driven-design-application';

import { CatalogEditionNotFoundException } from '../exceptions/catalog-edition-not-found.exception';
import type { AdminLog } from '../ports/admin-log';
import type { CatalogCuration } from '../ports/catalog-curation';
import { toEditionCorrection } from '../services/corrections';
import type { Actor } from '../services/manageable-reader';

export interface CorrectEditionInput extends Actor {
  isbn: string;
  title: string;
  subtitle?: string;
  publisher?: string;
  publishedYear?: number;
  language?: string;
}

export class CorrectEditionUseCase extends UseCase<CorrectEditionInput, void> {
  constructor(
    private readonly catalog: CatalogCuration,
    private readonly log: AdminLog,
  ) {
    super();
  }

  async execute({ adminId, adminName, isbn, ...input }: CorrectEditionInput): Promise<void> {
    const correction = toEditionCorrection(input);
    const edition = await this.catalog.findEdition(isbn);

    if (!edition) {
      throw new CatalogEditionNotFoundException(isbn);
    }

    await this.catalog.correctEdition(isbn, correction);
    await this.log.record({
      adminId,
      adminName,
      action: 'correct-edition',
      targetName: edition.bookTitle,
      detail: `ISBN ${isbn}`,
    });
  }
}
