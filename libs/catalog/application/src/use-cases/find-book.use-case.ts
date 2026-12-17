import {
  NotFoundException,
  type UnitOfWork,
  UseCase,
} from '@owned/domain-driven-design-application';

import type { CatalogRepository } from '../ports/catalog.repository';
import type { BookSource, MetadataProvider } from '../ports/metadata-provider';
import { type BookView, toBookView } from '../views/book-view';

export class FindBookUseCase extends UseCase<BookSource, BookView> {
  constructor(
    private readonly catalog: CatalogRepository,
    private readonly provider: MetadataProvider,
    private readonly uow: UnitOfWork,
  ) {
    super();
  }

  async execute(source: BookSource): Promise<BookView> {
    const known = await this.catalog.findBookBySource(source);

    if (known) {
      return toBookView(known);
    }

    const found = await this.provider.findBook(source);

    if (!found) {
      throw new NotFoundException('Book', `${source.provider}/${source.bookId}`);
    }

    return toBookView(await this.uow.run(() => this.catalog.findOrAddBook(found)));
  }
}
