import { Module } from '@nestjs/common';

import type { Database } from '@owned/database';
import { Clock } from '@owned/domain-driven-design-application';
import { KyselyUnitOfWork, KyselyUnitOfWorkModule } from '@owned/kysely-unit-of-work';
import { SystemClockModule } from '@owned/system-clock';

import { EntryJournal } from './journals/entry-journal';
import { ReadingJournal } from './journals/reading-journal';
import { SyncLog } from './persistence/sync-log';

@Module({
  imports: [KyselyUnitOfWorkModule, SystemClockModule],
  providers: [
    {
      provide: EntryJournal,
      useFactory: (uow: KyselyUnitOfWork<Database>, clock: Clock) => new EntryJournal(uow, clock),
      inject: [KyselyUnitOfWork, Clock],
    },
    {
      provide: ReadingJournal,
      useFactory: (uow: KyselyUnitOfWork<Database>, clock: Clock) => new ReadingJournal(uow, clock),
      inject: [KyselyUnitOfWork, Clock],
    },
    {
      provide: SyncLog,
      useFactory: (uow: KyselyUnitOfWork<Database>, clock: Clock) => new SyncLog(uow, clock),
      inject: [KyselyUnitOfWork, Clock],
    },
  ],
  exports: [EntryJournal, ReadingJournal, SyncLog],
})
export class SyncJournalModule {}
