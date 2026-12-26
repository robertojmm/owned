import { type DescriptionSource, Edition } from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';
import {
  type Clock,
  NotFoundException,
  type UnitOfWork,
  UseCase,
} from '@owned/domain-driven-design-application';
import { BookId, UserId } from '@owned/shared-kernel';

import type { CatalogRepository } from '../ports/catalog.repository';
import type { CatalogInformationRepository } from '../ports/catalog-information.repository';
import type { MetadataProvider } from '../ports/metadata-provider';
import type { SummaryProvider } from '../ports/summary-provider';
import { BookInformationFetcher } from '../services/book-information-fetcher';

export interface RefreshBookInformationInput {
  bookId: string;
  userId: string;
}

export interface RefreshedDescription {
  source: DescriptionSource;
  language: Nullish<string>;
}

export interface RefreshedBookInformation {
  descriptions: RefreshedDescription[];
  editionCount: number;
}

export class RefreshBookInformationUseCase extends UseCase<
  RefreshBookInformationInput,
  RefreshedBookInformation
> {
  private readonly fetcher: BookInformationFetcher;

  constructor(
    private readonly catalog: CatalogRepository,
    private readonly information: CatalogInformationRepository,
    private readonly provider: MetadataProvider,
    summaries: SummaryProvider,
    private readonly uow: UnitOfWork,
    private readonly clock: Clock,
  ) {
    super();
    this.fetcher = new BookInformationFetcher(provider, summaries);
  }

  async execute({
    bookId,
    userId,
  }: RefreshBookInformationInput): Promise<RefreshedBookInformation> {
    const id = BookId.fromString(bookId);
    const reader = UserId.fromString(userId);
    const book = await this.catalog.findBook(id, reader);

    if (!book) {
      throw new NotFoundException('Book', bookId);
    }

    const [state] = await this.catalog.findSources(id);

    if (!state) {
      return { descriptions: [], editionCount: 0 };
    }

    const found = { source: state.source, title: book.title, authors: book.authors };
    const kept = await this.information.findBook(id);
    const information = await this.fetcher.fetch(found, kept?.information);
    const listed = await this.provider.findEditions(found);

    await this.uow.run(async () => {
      const now = this.clock.now();

      await this.catalog.addEditions(
        state.source,
        listed.map(({ isbn, details }) => new Edition(isbn, id, details)),
        now,
      );
      await this.information.saveBook(id, information, now);
    });

    const editions = await this.catalog.findEditions(id, reader);

    const expired = await this.uow.run(() =>
      this.information.expireEditions(editions.map(edition => edition.isbn)),
    );

    return {
      descriptions: information.descriptions.map(({ source, language }) => ({ source, language })),
      editionCount: expired,
    };
  }
}
