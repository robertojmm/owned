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
import { EntryJournal, EntryJournalModule } from '@owned/sync-journal';
import { SystemClockModule } from '@owned/system-clock';

import { SyncController } from './http/sync.controller';
import { PullEntriesQuery } from './queries/pull-entries.query';
import { PushOperationsUseCase } from './use-cases/push-operations.use-case';

@Module({
  imports: [CollectionModule, EntryJournalModule, KyselyUnitOfWorkModule, SystemClockModule],
  controllers: [SyncController],
  providers: [
    {
      provide: PushOperationsUseCase,
      useFactory: (
        addOwnedBook: AddOwnedBookUseCase,
        addWantedBook: AddWantedBookUseCase,
        collection: CollectionRepository,
        directory: BookDirectory,
        journal: EntryJournal,
        uow: KyselyUnitOfWork<Database>,
        clock: Clock,
      ) =>
        new PushOperationsUseCase(
          addOwnedBook,
          addWantedBook,
          collection,
          directory,
          journal,
          uow,
          clock,
        ),
      inject: [
        AddOwnedBookUseCase,
        AddWantedBookUseCase,
        CollectionRepository,
        BookDirectory,
        EntryJournal,
        KyselyUnitOfWork,
        Clock,
      ],
    },
    {
      provide: PullEntriesQuery,
      useFactory: (journal: EntryJournal) => new PullEntriesQuery(journal),
      inject: [EntryJournal],
    },
  ],
})
export class SyncModule {}
