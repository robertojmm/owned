import { UseCase } from '@owned/domain-driven-design-application';

import { CatalogBookNotFoundException } from '../exceptions/catalog-book-not-found.exception';
import { SameBookMergeException } from '../exceptions/same-book-merge.exception';
import type { AdminLog } from '../ports/admin-log';
import type { CatalogCuration, MergeOutcome } from '../ports/catalog-curation';
import type { Actor } from '../services/manageable-reader';

export interface MergeBooksInput extends Actor {
  keptBookId: string;
  goneBookId: string;
}

export class MergeBooksUseCase extends UseCase<MergeBooksInput, MergeOutcome> {
  constructor(
    private readonly catalog: CatalogCuration,
    private readonly log: AdminLog,
  ) {
    super();
  }

  async execute({
    adminId,
    adminName,
    keptBookId,
    goneBookId,
  }: MergeBooksInput): Promise<MergeOutcome> {
    if (keptBookId === goneBookId) {
      throw new SameBookMergeException();
    }

    const [kept, gone] = await Promise.all([
      this.catalog.find(keptBookId),
      this.catalog.find(goneBookId),
    ]);

    if (!kept) {
      throw new CatalogBookNotFoundException(keptBookId);
    }
    if (!gone) {
      throw new CatalogBookNotFoundException(goneBookId);
    }

    const outcome = await this.catalog.merge(keptBookId, goneBookId);
    await this.log.record({
      adminId,
      adminName,
      action: 'merge-books',
      targetName: kept.title,
      detail: `${gone.title} (${gone.authors.join(', ')})`,
    });

    return outcome;
  }
}
