import { UseCase } from '@owned/domain-driven-design-application';

import { CatalogEditionNotFoundException } from '../exceptions/catalog-edition-not-found.exception';
import type { AdminLog } from '../ports/admin-log';
import type { CatalogCuration } from '../ports/catalog-curation';
import type { Actor } from '../services/manageable-reader';

export interface RestoreCoverInput extends Actor {
  isbn: string;
}

export class RestoreCoverUseCase extends UseCase<RestoreCoverInput, void> {
  constructor(
    private readonly catalog: CatalogCuration,
    private readonly log: AdminLog,
  ) {
    super();
  }

  async execute({ adminId, adminName, isbn }: RestoreCoverInput): Promise<void> {
    const edition = await this.catalog.findEdition(isbn);

    if (!edition) {
      throw new CatalogEditionNotFoundException(isbn);
    }

    if (await this.catalog.restoreCover(isbn)) {
      await this.log.record({
        adminId,
        adminName,
        action: 'restore-cover',
        targetName: edition.bookTitle,
        detail: `ISBN ${isbn}`,
      });
    }
  }
}
