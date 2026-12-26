import { UseCase } from '@owned/domain-driven-design-application';
import { BookId } from '@owned/shared-kernel';

import type { CatalogRepository } from '../ports/catalog.repository';
import type { EditionsFetcher } from '../services/editions-fetcher';

export interface BorrowCoverInput {
  bookId: string;
}

export class BorrowCoverUseCase extends UseCase<BorrowCoverInput, void> {
  constructor(
    private readonly catalog: CatalogRepository,
    private readonly editions: EditionsFetcher,
  ) {
    super();
  }

  async execute({ bookId }: BorrowCoverInput): Promise<void> {
    const id = BookId.fromString(bookId);
    const stale = (await this.catalog.findSources(id)).filter(
      ({ editionsFetchedAt }) => !this.editions.isUpToDate(editionsFetchedAt),
    );
    const book = stale.length > 0 ? await this.catalog.findBook(id) : undefined;

    if (!book) {
      return;
    }

    for (const { source } of stale) {
      await this.editions.fetch(book, source);
    }
  }
}
