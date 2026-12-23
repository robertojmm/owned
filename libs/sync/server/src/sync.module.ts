import { Module } from '@nestjs/common';

import {
  AddOwnedBookUseCase,
  AddWantedBookUseCase,
  BookDirectory,
  CollectionRepository,
} from '@owned/collection-application';
import { CollectionModule } from '@owned/collection-infrastructure';
import type { Database } from '@owned/database';
import { Clock } from '@owned/domain-driven-design-application';
import { KyselyUnitOfWork, KyselyUnitOfWorkModule } from '@owned/kysely-unit-of-work';
import {
  RateBookUseCase,
  RemoveRatingUseCase,
  RemoveReadingUseCase,
  SaveReadingUseCase,
} from '@owned/reading-application';
import { ReadingModule } from '@owned/reading-infrastructure';
import { EntryJournal, ReadingJournal, SyncJournalModule, SyncLog } from '@owned/sync-journal';
import type { EntryState, ReadingState } from '@owned/sync-protocol';
import { SystemClockModule } from '@owned/system-clock';

import { SyncController } from './http/sync.controller';
import { PullEntriesQuery } from './queries/pull-entries.query';
import { EntryOperations } from './services/entry-operations';
import { ReadingOperations } from './services/reading-operations';
import { ForgetOldOperationsUseCase } from './use-cases/forget-old-operations.use-case';
import { PushOperationsUseCase } from './use-cases/push-operations.use-case';

@Module({
  imports: [
    CollectionModule,
    KyselyUnitOfWorkModule,
    ReadingModule,
    SyncJournalModule,
    SystemClockModule,
  ],
  controllers: [SyncController],
  providers: [
    {
      provide: EntryOperations,
      useFactory: (
        addOwnedBook: AddOwnedBookUseCase,
        addWantedBook: AddWantedBookUseCase,
        collection: CollectionRepository,
        directory: BookDirectory,
        journal: EntryJournal,
      ) => new EntryOperations(addOwnedBook, addWantedBook, collection, directory, journal),
      inject: [
        AddOwnedBookUseCase,
        AddWantedBookUseCase,
        CollectionRepository,
        BookDirectory,
        EntryJournal,
      ],
    },
    {
      provide: ReadingOperations,
      useFactory: (
        saveReading: SaveReadingUseCase,
        removeReading: RemoveReadingUseCase,
        rateBook: RateBookUseCase,
        removeRating: RemoveRatingUseCase,
        journal: ReadingJournal,
      ) => new ReadingOperations(saveReading, removeReading, rateBook, removeRating, journal),
      inject: [
        SaveReadingUseCase,
        RemoveReadingUseCase,
        RateBookUseCase,
        RemoveRatingUseCase,
        ReadingJournal,
      ],
    },
    {
      provide: PushOperationsUseCase,
      useFactory: (
        entryOperations: EntryOperations,
        readingOperations: ReadingOperations,
        journal: EntryJournal,
        uow: KyselyUnitOfWork<Database>,
        clock: Clock,
      ) => new PushOperationsUseCase(entryOperations, readingOperations, journal, uow, clock),
      inject: [EntryOperations, ReadingOperations, EntryJournal, KyselyUnitOfWork, Clock],
    },
    {
      provide: PullEntriesQuery,
      useFactory: (log: SyncLog<EntryState | ReadingState>) => new PullEntriesQuery(log),
      inject: [SyncLog],
    },
    {
      provide: ForgetOldOperationsUseCase,
      useFactory: (uow: KyselyUnitOfWork<Database>, clock: Clock) =>
        new ForgetOldOperationsUseCase(uow, clock),
      inject: [KyselyUnitOfWork, Clock],
    },
  ],
  exports: [ForgetOldOperationsUseCase],
})
export class SyncModule {}
