import { type Clock, UseCase } from '@owned/domain-driven-design-application';

import { CatalogEditionNotFoundException } from '../exceptions/catalog-edition-not-found.exception';
import { NotACoverLenderException } from '../exceptions/not-a-cover-lender.exception';
import type { AdminLog } from '../ports/admin-log';
import type { CatalogCuration } from '../ports/catalog-curation';
import type { Actor } from '../services/manageable-reader';

export interface ChooseCoverInput extends Actor {
  isbn: string;
  lenderIsbn: string;
}

export class ChooseCoverUseCase extends UseCase<ChooseCoverInput, void> {
  constructor(
    private readonly catalog: CatalogCuration,
    private readonly log: AdminLog,
    private readonly clock: Clock,
  ) {
    super();
  }

  async execute({ adminId, adminName, isbn, lenderIsbn }: ChooseCoverInput): Promise<void> {
    const edition = await this.catalog.findEdition(isbn);
    const choices = edition && (await this.catalog.findCoverChoices(isbn));

    if (!edition || !choices) {
      throw new CatalogEditionNotFoundException(isbn);
    }

    const lender = choices.lenders.find(candidate => candidate.isbn === lenderIsbn);

    if (!lender) {
      throw new NotACoverLenderException(lenderIsbn);
    }

    await this.catalog.chooseCover(isbn, lender.coverUrl, this.clock.now());
    await this.log.record({
      adminId,
      adminName,
      action: 'choose-cover',
      targetName: edition.bookTitle,
      detail: `ISBN ${isbn} ← ${lenderIsbn}`,
    });
  }
}
