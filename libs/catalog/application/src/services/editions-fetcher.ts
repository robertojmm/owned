import { type Book, Edition } from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';
import type { Clock, UnitOfWork } from '@owned/domain-driven-design-application';

import type { CatalogRepository } from '../ports/catalog.repository';
import type { BookSource, MetadataProvider } from '../ports/metadata-provider';

const DAYS_UP_TO_DATE = 30;
const ONE_DAY_IN_MS = 24 * 60 * 60 * 1000;

export class EditionsFetcher {
  constructor(
    private readonly catalog: CatalogRepository,
    private readonly provider: MetadataProvider,
    private readonly uow: UnitOfWork,
    private readonly clock: Clock,
  ) {}

  isUpToDate(fetchedAt: Nullish<Date>): boolean {
    const age = fetchedAt
      ? this.clock.now().getTime() - fetchedAt.getTime()
      : Number.POSITIVE_INFINITY;

    return age < DAYS_UP_TO_DATE * ONE_DAY_IN_MS;
  }

  async fetch(book: Book, source: BookSource): Promise<void> {
    const found = await this.provider.findEditions({
      source,
      title: book.title,
      authors: book.authors,
    });
    const editions = found.map(({ isbn, details }) => new Edition(isbn, book.id, details));

    await this.uow.run(() => this.catalog.addEditions(source, editions, this.clock.now()));
  }
}
