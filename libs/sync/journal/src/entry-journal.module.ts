import { Module } from '@nestjs/common';

import type { Database } from '@owned/database';
import { Clock } from '@owned/domain-driven-design-application';
import { KyselyUnitOfWork, KyselyUnitOfWorkModule } from '@owned/kysely-unit-of-work';
import { SystemClockModule } from '@owned/system-clock';

import { EntryJournal } from './entry-journal';

@Module({
  imports: [KyselyUnitOfWorkModule, SystemClockModule],
  providers: [
    {
      provide: EntryJournal,
      useFactory: (uow: KyselyUnitOfWork<Database>, clock: Clock) => new EntryJournal(uow, clock),
      inject: [KyselyUnitOfWork, Clock],
    },
  ],
  exports: [EntryJournal],
})
export class EntryJournalModule {}
