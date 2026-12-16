import { Module } from '@nestjs/common';

import {
  CatalogRepository,
  FindEditionUseCase,
  MetadataProvider,
  SearchBooksQuery,
} from '@owned/catalog-application';
import type { Database } from '@owned/database';
import { UnitOfWork } from '@owned/domain-driven-design-application';
import { KyselyUnitOfWork, KyselyUnitOfWorkModule } from '@owned/kysely-unit-of-work';

import { CatalogController } from './http/catalog.controller';
import { KyselyCatalogRepository } from './kysely-catalog.repository';
import { OpenLibraryMetadataProvider } from './open-library/open-library.metadata-provider';

@Module({
  imports: [KyselyUnitOfWorkModule],
  controllers: [CatalogController],
  providers: [
    { provide: MetadataProvider, useFactory: () => new OpenLibraryMetadataProvider() },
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
      provide: SearchBooksQuery,
      useFactory: (provider: MetadataProvider) => new SearchBooksQuery(provider),
      inject: [MetadataProvider],
    },
  ],
})
export class CatalogModule {}
