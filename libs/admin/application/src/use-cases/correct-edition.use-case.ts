import { cleanText } from '@owned/catalog-domain';
import { UseCase } from '@owned/domain-driven-design-application';

import { CatalogEditionNotFoundException } from '../exceptions/catalog-edition-not-found.exception';
import { InvalidCorrectionException } from '../exceptions/invalid-correction.exception';
import type { AdminLog } from '../ports/admin-log';
import type { CatalogCuration } from '../ports/catalog-curation';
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
    const title = cleanText(input.title);

    if (!title) {
      throw new InvalidCorrectionException();
    }

    const edition = await this.catalog.findEdition(isbn);

    if (!edition) {
      throw new CatalogEditionNotFoundException(isbn);
    }

    await this.catalog.correctEdition(isbn, {
      title,
      subtitle: cleanText(input.subtitle) ?? null,
      publisher: cleanText(input.publisher) ?? null,
      publishedYear: input.publishedYear ?? null,
      language: cleanText(input.language)?.toLowerCase() ?? null,
    });
    await this.log.record({
      adminId,
      adminName,
      action: 'correct-edition',
      targetName: edition.bookTitle,
      detail: `ISBN ${isbn}`,
    });
  }
}
