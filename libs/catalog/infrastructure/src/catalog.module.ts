import { Module } from '@nestjs/common';

import {
  AddManualBookUseCase,
  BookUsage,
  CatalogRepository,
  EditManualBookUseCase,
  FindBookUseCase,
  FindEditionUseCase,
  GetBookQuery,
  ListEditionsUseCase,
  MetadataProvider,
  RemoveManualBookUseCase,
  SearchBooksQuery,
} from '@owned/catalog-application';
import type { Database } from '@owned/database';
import { Clock, UnitOfWork } from '@owned/domain-driven-design-application';
import { KyselyUnitOfWork, KyselyUnitOfWorkModule } from '@owned/kysely-unit-of-work';
import { EntryJournal, EntryJournalModule } from '@owned/sync-journal';
import { SystemClockModule } from '@owned/system-clock';
import { TemporaryStore } from '@owned/temporary-store';

import { CircuitBreakerMetadataProviderDecorator } from './decorators/circuit-breaker.metadata-provider-decorator';
import { NotFoundCacheMetadataProviderDecorator } from './decorators/not-found-cache.metadata-provider-decorator';
import { RateLimitMetadataProviderDecorator } from './decorators/rate-limit.metadata-provider-decorator';
import { CatalogController } from './http/catalog.controller';
import { OpenLibraryMetadataProvider } from './open-library/open-library.metadata-provider';
import { OPEN_LIBRARY } from './open-library/to-book-match';
import { KyselyBookUsage } from './persistence/kysely-book-usage';
import { KyselyCatalogRepository } from './persistence/kysely-catalog.repository';

@Module({
  imports: [KyselyUnitOfWorkModule, SystemClockModule, EntryJournalModule],
  controllers: [CatalogController],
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
      provide: CatalogRepository,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyCatalogRepository(uow),
      inject: [KyselyUnitOfWork],
    },
    {
      provide: FindEditionUseCase,
      useFactory: (catalog: CatalogRepository, provider: MetadataProvider, uow: UnitOfWork) =>
        new FindEditionUseCase(catalog, provider, uow),
      inject: [CatalogRepository, MetadataProvider, UnitOfWork],
    },
    {
      provide: FindBookUseCase,
      useFactory: (catalog: CatalogRepository, provider: MetadataProvider, uow: UnitOfWork) =>
        new FindBookUseCase(catalog, provider, uow),
      inject: [CatalogRepository, MetadataProvider, UnitOfWork],
    },
    {
      provide: ListEditionsUseCase,
      useFactory: (
        catalog: CatalogRepository,
        provider: MetadataProvider,
        uow: UnitOfWork,
        clock: Clock,
      ) => new ListEditionsUseCase(catalog, provider, uow, clock),
      inject: [CatalogRepository, MetadataProvider, UnitOfWork, Clock],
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
  exports: [FindEditionUseCase],
})
export class CatalogModule {}
