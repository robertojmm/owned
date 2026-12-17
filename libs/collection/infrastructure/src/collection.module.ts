import { Module } from '@nestjs/common';

import {
  AddOwnedBookUseCase,
  AddWantedBookUseCase,
  BookDirectory,
  CheckBookQuery,
  CollectionRepository,
  ListPendingBooksQuery,
  RemoveOwnedBookUseCase,
  RemoveWantedBookUseCase,
} from '@owned/collection-application';
import type { Database } from '@owned/database';
import { UnitOfWork } from '@owned/domain-driven-design-application';
import { KyselyUnitOfWork, KyselyUnitOfWorkModule } from '@owned/kysely-unit-of-work';

import { CollectionController } from './http/collection.controller';
import { KyselyBookDirectory } from './persistence/kysely-book-directory';
import { KyselyCollectionRepository } from './persistence/kysely-collection.repository';

@Module({
  imports: [KyselyUnitOfWorkModule],
  controllers: [CollectionController],
  providers: [
    {
      provide: CollectionRepository,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyCollectionRepository(uow),
      inject: [KyselyUnitOfWork],
    },
    {
      provide: BookDirectory,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyBookDirectory(uow),
      inject: [KyselyUnitOfWork],
    },
    {
      provide: CheckBookQuery,
      useFactory: (collection: CollectionRepository) => new CheckBookQuery(collection),
      inject: [CollectionRepository],
    },
    {
      provide: ListPendingBooksQuery,
      useFactory: (collection: CollectionRepository) => new ListPendingBooksQuery(collection),
      inject: [CollectionRepository],
    },
    {
      provide: AddOwnedBookUseCase,
      useFactory: (collection: CollectionRepository, directory: BookDirectory, uow: UnitOfWork) =>
        new AddOwnedBookUseCase(collection, directory, uow),
      inject: [CollectionRepository, BookDirectory, UnitOfWork],
    },
    {
      provide: AddWantedBookUseCase,
      useFactory: (collection: CollectionRepository, directory: BookDirectory, uow: UnitOfWork) =>
        new AddWantedBookUseCase(collection, directory, uow),
      inject: [CollectionRepository, BookDirectory, UnitOfWork],
    },
    {
      provide: RemoveOwnedBookUseCase,
      useFactory: (collection: CollectionRepository) => new RemoveOwnedBookUseCase(collection),
      inject: [CollectionRepository],
    },
    {
      provide: RemoveWantedBookUseCase,
      useFactory: (collection: CollectionRepository) => new RemoveWantedBookUseCase(collection),
      inject: [CollectionRepository],
    },
  ],
})
export class CollectionModule {}
