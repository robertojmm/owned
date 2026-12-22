import { Module } from '@nestjs/common';

import {
  CreateRecoveryCodeUseCase,
  Credentials,
  ExportPersonalDataQuery,
  GetRecoveryCodeStatusQuery,
  PersonalDataReader,
  RecoverAccountUseCase,
  RecoveryCodeRepository,
  RecoveryCodeSecrets,
} from '@owned/account-application';
import { AUTH, type Auth } from '@owned/auth';
import type { Database } from '@owned/database';
import { Clock } from '@owned/domain-driven-design-application';
import { KyselyUnitOfWork, KyselyUnitOfWorkModule } from '@owned/kysely-unit-of-work';
import { SystemClockModule } from '@owned/system-clock';

import { BetterAuthCredentials } from './adapters/better-auth-credentials';
import { CryptoRecoveryCodeSecrets } from './adapters/crypto-recovery-code-secrets';
import { AccountController } from './http/account.controller';
import { RecoveryController } from './http/recovery.controller';
import { KyselyPersonalDataReader } from './persistence/kysely-personal-data-reader';
import { KyselyRecoveryCodeRepository } from './persistence/kysely-recovery-code.repository';

@Module({
  imports: [KyselyUnitOfWorkModule, SystemClockModule],
  controllers: [AccountController, RecoveryController],
  providers: [
    {
      provide: RecoveryCodeRepository,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyRecoveryCodeRepository(uow),
      inject: [KyselyUnitOfWork],
    },
    { provide: RecoveryCodeSecrets, useValue: new CryptoRecoveryCodeSecrets() },
    {
      provide: Credentials,
      useFactory: (auth: Auth, uow: KyselyUnitOfWork<Database>) =>
        new BetterAuthCredentials(auth, uow),
      inject: [AUTH, KyselyUnitOfWork],
    },
    {
      provide: PersonalDataReader,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyPersonalDataReader(uow),
      inject: [KyselyUnitOfWork],
    },
    {
      provide: GetRecoveryCodeStatusQuery,
      useFactory: (codes: RecoveryCodeRepository) => new GetRecoveryCodeStatusQuery(codes),
      inject: [RecoveryCodeRepository],
    },
    {
      provide: CreateRecoveryCodeUseCase,
      useFactory: (codes: RecoveryCodeRepository, secrets: RecoveryCodeSecrets) =>
        new CreateRecoveryCodeUseCase(codes, secrets),
      inject: [RecoveryCodeRepository, RecoveryCodeSecrets],
    },
    {
      provide: RecoverAccountUseCase,
      useFactory: (
        credentials: Credentials,
        codes: RecoveryCodeRepository,
        secrets: RecoveryCodeSecrets,
      ) => new RecoverAccountUseCase(credentials, codes, secrets),
      inject: [Credentials, RecoveryCodeRepository, RecoveryCodeSecrets],
    },
    {
      provide: ExportPersonalDataQuery,
      useFactory: (reader: PersonalDataReader, clock: Clock) =>
        new ExportPersonalDataQuery(reader, clock),
      inject: [PersonalDataReader, Clock],
    },
  ],
})
export class AccountModule {}
