import {
  type BookInformation,
  createBookInformation,
  createEditionInformation,
  type EditionInformation,
} from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';
import {
  type Clock,
  NotFoundException,
  UnavailableException,
  type UnitOfWork,
  UseCase,
} from '@owned/domain-driven-design-application';
import { Isbn, UserId } from '@owned/shared-kernel';

import type { CatalogRepository } from '../ports/catalog.repository';
import type {
  CatalogInformationRepository,
  Fetched,
} from '../ports/catalog-information.repository';
import type { MetadataProvider } from '../ports/metadata-provider';
import type { FoundSummary, SummaryProvider } from '../ports/summary-provider';
import {
  type EditionInformationView,
  toEditionInformationView,
} from '../views/edition-information-view';

const DAYS_UP_TO_DATE = 30;
const ONE_DAY_IN_MS = 24 * 60 * 60 * 1000;

export interface GetEditionInformationInput {
  isbn: string;
  userId: string;
  language: string;
}

export class GetEditionInformationUseCase extends UseCase<
  GetEditionInformationInput,
  EditionInformationView
> {
  constructor(
    private readonly catalog: CatalogRepository,
    private readonly information: CatalogInformationRepository,
    private readonly provider: MetadataProvider,
    private readonly summaries: SummaryProvider,
    private readonly uow: UnitOfWork,
    private readonly clock: Clock,
  ) {
    super();
  }

  async execute({
    isbn: code,
    userId,
    language,
  }: GetEditionInformationInput): Promise<EditionInformationView> {
    const isbn = Isbn.fromString(code);
    const entry = await this.catalog.findByIsbn(isbn, UserId.fromString(userId));

    if (!entry) {
      throw new NotFoundException('Edition', code);
    }

    const [state] = await this.catalog.findSources(entry.book.id);

    if (!state) {
      return toEditionInformationView(undefined, undefined, language);
    }

    const book = await this.refresh<BookInformation>(
      () => this.information.findBook(entry.book.id),
      async kept => {
        const [found, summaries] = await Promise.all([
          this.provider.findBookInformation(state.source),
          this.summaries
            .findSummaries({
              source: state.source,
              title: entry.book.title,
              authors: entry.book.authors,
            })
            .catch(() => keptSummaries(kept)),
        ]);

        return createBookInformation(found ?? {}, summaries);
      },
      (information, fetchedAt) => this.information.saveBook(entry.book.id, information, fetchedAt),
    );
    const edition = await this.refresh<EditionInformation>(
      () => this.information.findEdition(isbn),
      async () =>
        createEditionInformation((await this.provider.findEditionInformation(isbn)) ?? {}),
      (information, fetchedAt) => this.information.saveEdition(isbn, information, fetchedAt),
    );

    return toEditionInformationView(book, edition, language);
  }

  private async refresh<Information>(
    find: () => Promise<Nullish<Fetched<Information>>>,
    fetch: (kept: Nullish<Information>) => Promise<Information>,
    save: (information: Information, fetchedAt: Date) => Promise<void>,
  ): Promise<Information> {
    const kept = await find();

    if (kept && this.isUpToDate(kept.fetchedAt)) {
      return kept.information;
    }

    try {
      const information = await fetch(kept?.information);

      await this.uow.run(() => save(information, this.clock.now()));

      return information;
    } catch (error) {
      if (kept && error instanceof UnavailableException) {
        return kept.information;
      }

      throw error;
    }
  }

  private isUpToDate(fetchedAt: Date): boolean {
    return this.clock.now().getTime() - fetchedAt.getTime() < DAYS_UP_TO_DATE * ONE_DAY_IN_MS;
  }
}

function keptSummaries(kept: Nullish<BookInformation>): FoundSummary[] {
  return (kept?.descriptions ?? []).flatMap(({ source, language, text, url }) =>
    source === 'wikipedia' && language && url ? [{ language, text, url }] : [],
  );
}
