import { randomBytes } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { Module } from '@nestjs/common';

import { FindEditionUseCase } from '@owned/catalog-application';
import { CatalogModule } from '@owned/catalog-infrastructure';
import {
  AddBooksByIsbnUseCase,
  AddOwnedBookUseCase,
  AddWantedBookUseCase,
  BookDirectory,
  BookIdentifier,
  CheckBookQuery,
  CollectionRepository,
  GetSharedWishListQuery,
  GetWishListShareQuery,
  IdentificationQueue,
  IdentifyPendingBooksUseCase,
  ListPendingBooksQuery,
  ListShelfQuery,
  PendingBooksReader,
  RemoveOwnedBookUseCase,
  RemoveWantedBookUseCase,
  RequeuePendingBooksUseCase,
  ShareWishListUseCase,
  ShelfReader,
  StopSharingWishListUseCase,
  WishListShares,
} from '@owned/collection-application';
import type { Database } from '@owned/database';
import { UnitOfWork } from '@owned/domain-driven-design-application';
import { JobQueue } from '@owned/job-queue';
import { KyselyUnitOfWork, KyselyUnitOfWorkModule } from '@owned/kysely-unit-of-work';
import { EntryJournal, SyncJournalModule } from '@owned/sync-journal';

import { CatalogBookIdentifier } from './catalog/catalog-book-identifier';
import { CollectionController } from './http/collection.controller';
import { SharedWishListController } from './http/shared-wish-list.controller';
import { WishListShareController } from './http/wish-list-share.controller';
import { IdentifyPendingBooksJob } from './jobs/identify-pending-books.job';
import { JobIdentificationQueue } from './jobs/job-identification-queue';
import { KyselyBookDirectory } from './persistence/kysely-book-directory';
import { KyselyCollectionRepository } from './persistence/kysely-collection.repository';
import { KyselyPendingBooksReader } from './persistence/kysely-pending-books-reader';
import { KyselyShelfReader } from './persistence/kysely-shelf-reader';
import { KyselyWishListShares } from './persistence/kysely-wish-list-shares';

@Module({
  imports: [KyselyUnitOfWorkModule, CatalogModule, SyncJournalModule],
  controllers: [CollectionController, WishListShareController, SharedWishListController],
  providers: [
    {
      provide: CollectionRepository,
      useFactory: (uow: KyselyUnitOfWork<Database>, journal: EntryJournal) =>
        new KyselyCollectionRepository(uow, journal),
      inject: [KyselyUnitOfWork, EntryJournal],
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
      provide: ShelfReader,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyShelfReader(uow),
      inject: [KyselyUnitOfWork],
    },
    {
      provide: ListShelfQuery,
      useFactory: (shelves: ShelfReader) => new ListShelfQuery(shelves),
      inject: [ShelfReader],
    },
    {
      provide: WishListShares,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyWishListShares(uow),
      inject: [KyselyUnitOfWork],
    },
    {
      provide: GetWishListShareQuery,
      useFactory: (shares: WishListShares) => new GetWishListShareQuery(shares),
      inject: [WishListShares],
    },
    {
      provide: ShareWishListUseCase,
      useFactory: (shares: WishListShares) => new ShareWishListUseCase(shares, randomBytes),
      inject: [WishListShares],
    },
    {
      provide: StopSharingWishListUseCase,
      useFactory: (shares: WishListShares) => new StopSharingWishListUseCase(shares),
      inject: [WishListShares],
    },
    {
      provide: GetSharedWishListQuery,
      useFactory: (shares: WishListShares, shelves: ShelfReader) =>
        new GetSharedWishListQuery(shares, shelves),
      inject: [WishListShares, ShelfReader],
    },
    {
      provide: ListPendingBooksQuery,
      useFactory: (collection: CollectionRepository) => new ListPendingBooksQuery(collection),
      inject: [CollectionRepository],
    },
    {
      provide: AddOwnedBookUseCase,
      useFactory: (
        collection: CollectionRepository,
        directory: BookDirectory,
        uow: UnitOfWork,
        identification: IdentificationQueue,
      ) => new AddOwnedBookUseCase(collection, directory, uow, identification),
      inject: [CollectionRepository, BookDirectory, UnitOfWork, IdentificationQueue],
    },
    {
      provide: AddWantedBookUseCase,
      useFactory: (
        collection: CollectionRepository,
        directory: BookDirectory,
        uow: UnitOfWork,
        identification: IdentificationQueue,
      ) => new AddWantedBookUseCase(collection, directory, uow, identification),
      inject: [CollectionRepository, BookDirectory, UnitOfWork, IdentificationQueue],
    },
    {
      provide: AddBooksByIsbnUseCase,
      useFactory: (
        collection: CollectionRepository,
        directory: BookDirectory,
        uow: UnitOfWork,
        identification: IdentificationQueue,
      ) => new AddBooksByIsbnUseCase(collection, directory, uow, identification),
      inject: [CollectionRepository, BookDirectory, UnitOfWork, IdentificationQueue],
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
    {
      provide: IdentificationQueue,
      useFactory: (jobs: JobQueue) => new JobIdentificationQueue(jobs),
      inject: [JobQueue],
    },
    {
      provide: PendingBooksReader,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyPendingBooksReader(uow),
      inject: [KyselyUnitOfWork],
    },
    {
      provide: BookIdentifier,
      useFactory: (findEdition: FindEditionUseCase) => new CatalogBookIdentifier(findEdition),
      inject: [FindEditionUseCase],
    },
    {
      provide: RequeuePendingBooksUseCase,
      useFactory: (pendingBooks: PendingBooksReader, identification: IdentificationQueue) =>
        new RequeuePendingBooksUseCase(pendingBooks, identification),
      inject: [PendingBooksReader, IdentificationQueue],
    },
    {
      provide: IdentifyPendingBooksUseCase,
      useFactory: (
        pendingBooks: PendingBooksReader,
        identifier: BookIdentifier,
        collection: CollectionRepository,
        addOwnedBook: AddOwnedBookUseCase,
        addWantedBook: AddWantedBookUseCase,
        identification: IdentificationQueue,
        uow: UnitOfWork,
      ) =>
        new IdentifyPendingBooksUseCase(
          pendingBooks,
          identifier,
          collection,
          addOwnedBook,
          addWantedBook,
          identification,
          uow,
          sleep,
        ),
      inject: [
        PendingBooksReader,
        BookIdentifier,
        CollectionRepository,
        AddOwnedBookUseCase,
        AddWantedBookUseCase,
        IdentificationQueue,
        UnitOfWork,
      ],
    },
    IdentifyPendingBooksJob,
  ],
  exports: [
    AddOwnedBookUseCase,
    AddWantedBookUseCase,
    BookDirectory,
    CollectionRepository,
    RequeuePendingBooksUseCase,
  ],
})
export class CollectionModule {}
