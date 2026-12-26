import { setTimeout as sleep } from 'node:timers/promises';
import { Module } from '@nestjs/common';

import {
  AddManualBookUseCase,
  BookUsage,
  BorrowCoverUseCase,
  CatalogInformationRepository,
  CatalogRepository,
  CoverImages,
  CoverSearches,
  EditionsFetcher,
  EditManualBookUseCase,
  FindBookUseCase,
  FindEditionUseCase,
  GetBookQuery,
  GetCoverQuery,
  GetEditionInformationUseCase,
  ListEditionsUseCase,
  LookUpEditionDetailsUseCase,
  MetadataProvider,
  RefreshBookInformationUseCase,
  RemoveManualBookUseCase,
  SearchBooksQuery,
  SummaryProvider,
} from '@owned/catalog-application';
import type { Database } from '@owned/database';
import { Clock, UnitOfWork } from '@owned/domain-driven-design-application';
import { JobQueue } from '@owned/job-queue';
import { KyselyUnitOfWork, KyselyUnitOfWorkModule } from '@owned/kysely-unit-of-work';
import { EntryJournal, SyncJournalModule } from '@owned/sync-journal';
import { SystemClockModule } from '@owned/system-clock';
import { TemporaryStore } from '@owned/temporary-store';

import { JobCoverSearches } from './adapters/job-cover-searches';
import { CircuitBreakerMetadataProviderDecorator } from './decorators/circuit-breaker.metadata-provider-decorator';
import { CircuitBreakerSummaryProviderDecorator } from './decorators/circuit-breaker.summary-provider-decorator';
import { NotFoundCacheMetadataProviderDecorator } from './decorators/not-found-cache.metadata-provider-decorator';
import { RateLimitMetadataProviderDecorator } from './decorators/rate-limit.metadata-provider-decorator';
import { RateLimitSummaryProviderDecorator } from './decorators/rate-limit.summary-provider-decorator';
import { CatalogController } from './http/catalog.controller';
import { CoverController } from './http/cover.controller';
import { BorrowCoverJob } from './jobs/borrow-cover.job';
import { LookUpEditionDetailsJob } from './jobs/look-up-edition-details.job';
import { OpenLibraryMetadataProvider } from './open-library/open-library.metadata-provider';
import { OpenLibraryCoverImages } from './open-library/open-library-cover-images';
import { OPEN_LIBRARY } from './open-library/to-book-match';
import { KyselyBookUsage } from './persistence/kysely-book-usage';
import { KyselyCatalogRepository } from './persistence/kysely-catalog.repository';
import { KyselyCatalogInformationRepository } from './persistence/kysely-catalog-information.repository';
import { WIKIPEDIA, WikipediaSummaryProvider } from './wikipedia/wikipedia.summary-provider';

@Module({
  imports: [KyselyUnitOfWorkModule, SystemClockModule, SyncJournalModule],
  controllers: [CatalogController, CoverController],
  providers: [
    {
      provide: MetadataProvider,
      useFactory: (store: TemporaryStore) =>
        new NotFoundCacheMetadataProviderDecorator(
          OPEN_LIBRARY,
          new CircuitBreakerMetadataProviderDecorator(
            OPEN_LIBRARY,
            new RateLimitMetadataProviderDecorator(
              OPEN_LIBRARY,
              new OpenLibraryMetadataProvider(),
              store,
            ),
            store,
          ),
          store,
        ),
      inject: [TemporaryStore],
    },
    {
      provide: SummaryProvider,
      useFactory: (store: TemporaryStore) =>
        new CircuitBreakerSummaryProviderDecorator(
          WIKIPEDIA,
          new RateLimitSummaryProviderDecorator(WIKIPEDIA, new WikipediaSummaryProvider(), store),
          store,
        ),
      inject: [TemporaryStore],
    },
    {
      provide: CoverImages,
      useFactory: () => new OpenLibraryCoverImages(),
    },
    {
      provide: GetCoverQuery,
      useFactory: (covers: CoverImages) => new GetCoverQuery(covers),
      inject: [CoverImages],
    },
    {
      provide: CatalogRepository,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyCatalogRepository(uow),
      inject: [KyselyUnitOfWork],
    },
    {
      provide: CatalogInformationRepository,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyCatalogInformationRepository(uow),
      inject: [KyselyUnitOfWork],
    },
    {
      provide: GetEditionInformationUseCase,
      useFactory: (
        catalog: CatalogRepository,
        information: CatalogInformationRepository,
        provider: MetadataProvider,
        summaries: SummaryProvider,
        uow: UnitOfWork,
        clock: Clock,
      ) => new GetEditionInformationUseCase(catalog, information, provider, summaries, uow, clock),
      inject: [
        CatalogRepository,
        CatalogInformationRepository,
        MetadataProvider,
        SummaryProvider,
        UnitOfWork,
        Clock,
      ],
    },
    {
      provide: RefreshBookInformationUseCase,
      useFactory: (
        catalog: CatalogRepository,
        information: CatalogInformationRepository,
        provider: MetadataProvider,
        summaries: SummaryProvider,
        uow: UnitOfWork,
        clock: Clock,
      ) => new RefreshBookInformationUseCase(catalog, information, provider, summaries, uow, clock),
      inject: [
        CatalogRepository,
        CatalogInformationRepository,
        MetadataProvider,
        SummaryProvider,
        UnitOfWork,
        Clock,
      ],
    },
    {
      provide: CoverSearches,
      useFactory: (jobs: JobQueue) => new JobCoverSearches(jobs),
      inject: [JobQueue],
    },
    {
      provide: FindEditionUseCase,
      useFactory: (
        catalog: CatalogRepository,
        provider: MetadataProvider,
        uow: UnitOfWork,
        coverSearches: CoverSearches,
      ) => new FindEditionUseCase(catalog, provider, uow, coverSearches),
      inject: [CatalogRepository, MetadataProvider, UnitOfWork, CoverSearches],
    },
    {
      provide: EditionsFetcher,
      useFactory: (
        catalog: CatalogRepository,
        provider: MetadataProvider,
        uow: UnitOfWork,
        clock: Clock,
      ) => new EditionsFetcher(catalog, provider, uow, clock),
      inject: [CatalogRepository, MetadataProvider, UnitOfWork, Clock],
    },
    {
      provide: BorrowCoverUseCase,
      useFactory: (catalog: CatalogRepository, editions: EditionsFetcher) =>
        new BorrowCoverUseCase(catalog, editions),
      inject: [CatalogRepository, EditionsFetcher],
    },
    BorrowCoverJob,
    {
      provide: LookUpEditionDetailsUseCase,
      useFactory: (
        information: CatalogInformationRepository,
        provider: MetadataProvider,
        uow: UnitOfWork,
        clock: Clock,
      ) => new LookUpEditionDetailsUseCase(information, provider, uow, clock, sleep),
      inject: [CatalogInformationRepository, MetadataProvider, UnitOfWork, Clock],
    },
    LookUpEditionDetailsJob,
    {
      provide: FindBookUseCase,
      useFactory: (catalog: CatalogRepository, provider: MetadataProvider, uow: UnitOfWork) =>
        new FindBookUseCase(catalog, provider, uow),
      inject: [CatalogRepository, MetadataProvider, UnitOfWork],
    },
    {
      provide: ListEditionsUseCase,
      useFactory: (catalog: CatalogRepository, editions: EditionsFetcher) =>
        new ListEditionsUseCase(catalog, editions),
      inject: [CatalogRepository, EditionsFetcher],
    },
    {
      provide: SearchBooksQuery,
      useFactory: (catalog: CatalogRepository, provider: MetadataProvider) =>
        new SearchBooksQuery(catalog, provider),
      inject: [CatalogRepository, MetadataProvider],
    },
    {
      provide: GetBookQuery,
      useFactory: (catalog: CatalogRepository) => new GetBookQuery(catalog),
      inject: [CatalogRepository],
    },
    {
      provide: BookUsage,
      useFactory: (uow: KyselyUnitOfWork<Database>, journal: EntryJournal) =>
        new KyselyBookUsage(uow, journal),
      inject: [KyselyUnitOfWork, EntryJournal],
    },
    {
      provide: EditManualBookUseCase,
      useFactory: (catalog: CatalogRepository, usage: BookUsage, uow: UnitOfWork) =>
        new EditManualBookUseCase(catalog, usage, uow),
      inject: [CatalogRepository, BookUsage, UnitOfWork],
    },
    {
      provide: RemoveManualBookUseCase,
      useFactory: (catalog: CatalogRepository, usage: BookUsage, uow: UnitOfWork) =>
        new RemoveManualBookUseCase(catalog, usage, uow),
      inject: [CatalogRepository, BookUsage, UnitOfWork],
    },
    {
      provide: AddManualBookUseCase,
      useFactory: (catalog: CatalogRepository, uow: UnitOfWork) =>
        new AddManualBookUseCase(catalog, uow),
      inject: [CatalogRepository, UnitOfWork],
    },
  ],
  exports: [
    CatalogRepository,
    FindEditionUseCase,
    ListEditionsUseCase,
    RefreshBookInformationUseCase,
  ],
})
export class CatalogModule {}
