import { Module } from '@nestjs/common';
import type { Kysely } from 'kysely';

import { DATABASE_CONNECTION, type Database } from '@owned/database';
import { UnitOfWork } from '@owned/domain-driven-design-application';

import { KyselyUnitOfWork } from './kysely-unit-of-work';

@Module({
  providers: [
    {
      provide: KyselyUnitOfWork,
      useFactory: (connection: Kysely<Database>) => new KyselyUnitOfWork(connection),
      inject: [DATABASE_CONNECTION],
    },
    { provide: UnitOfWork, useExisting: KyselyUnitOfWork },
  ],
  exports: [KyselyUnitOfWork, UnitOfWork],
})
export class KyselyUnitOfWorkModule {}
