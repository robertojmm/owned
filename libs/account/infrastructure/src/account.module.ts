import { Module } from '@nestjs/common';

import {
  CheckInvitationQuery,
  CloseExpiredDemosUseCase,
  CreateInvitationUseCase,
  CreateRecoveryCodeUseCase,
  Credentials,
  DeleteExpiredInvitationsUseCase,
  DemoAccounts,
  DemoLibrary,
  ExportPersonalDataQuery,
  GetInvitationAllowanceQuery,
  GetRecoveryCodeStatusQuery,
  InvitationRepository,
  InvitationSecrets,
  PersonalDataReader,
  RecoverAccountUseCase,
  RecoveryCodeRepository,
  RecoveryCodeSecrets,
  SignUps,
  SignUpWithInvitationUseCase,
  StartDemoUseCase,
} from '@owned/account-application';
import { AUTH, type Auth } from '@owned/auth';
import { CatalogRepository } from '@owned/catalog-application';
import { CatalogModule } from '@owned/catalog-infrastructure';
import { AddOwnedBookUseCase, AddWantedBookUseCase } from '@owned/collection-application';
import { CollectionModule } from '@owned/collection-infrastructure';
import type { Database } from '@owned/database';
import { Clock, UnitOfWork } from '@owned/domain-driven-design-application';
import { KyselyUnitOfWork, KyselyUnitOfWorkModule } from '@owned/kysely-unit-of-work';
import { RateBookUseCase, SaveReadingUseCase } from '@owned/reading-application';
import { ReadingModule } from '@owned/reading-infrastructure';
import { SystemClockModule } from '@owned/system-clock';

import { BetterAuthCredentials } from './adapters/better-auth-credentials';
import { BetterAuthDemoAccounts } from './adapters/better-auth-demo-accounts';
import { BetterAuthSignUps } from './adapters/better-auth-sign-ups';
import { CryptoInvitationSecrets } from './adapters/crypto-invitation-secrets';
import { CryptoRecoveryCodeSecrets } from './adapters/crypto-recovery-code-secrets';
import { UseCaseDemoLibrary } from './adapters/use-case-demo-library';
import { AccountController } from './http/account.controller';
import { DemoController } from './http/demo.controller';
import { InvitationsController } from './http/invitations.controller';
import { RecoveryController } from './http/recovery.controller';
import { KyselyInvitationRepository } from './persistence/kysely-invitation.repository';
import { KyselyPersonalDataReader } from './persistence/kysely-personal-data-reader';
import { KyselyRecoveryCodeRepository } from './persistence/kysely-recovery-code.repository';

@Module({
  imports: [
    KyselyUnitOfWorkModule,
    SystemClockModule,
    CatalogModule,
    CollectionModule,
    ReadingModule,
  ],
  controllers: [AccountController, RecoveryController, DemoController, InvitationsController],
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
        uow: UnitOfWork,
      ) => new RecoverAccountUseCase(credentials, codes, secrets, uow),
      inject: [Credentials, RecoveryCodeRepository, RecoveryCodeSecrets, UnitOfWork],
    },
    {
      provide: ExportPersonalDataQuery,
      useFactory: (reader: PersonalDataReader, clock: Clock) =>
        new ExportPersonalDataQuery(reader, clock),
      inject: [PersonalDataReader, Clock],
    },
    {
      provide: DemoAccounts,
      useFactory: (auth: Auth, uow: KyselyUnitOfWork<Database>) =>
        new BetterAuthDemoAccounts(auth, uow),
      inject: [AUTH, KyselyUnitOfWork],
    },
    {
      provide: DemoLibrary,
      useFactory: (
        catalog: CatalogRepository,
        uow: UnitOfWork,
        addOwnedBook: AddOwnedBookUseCase,
        addWantedBook: AddWantedBookUseCase,
        saveReading: SaveReadingUseCase,
        rateBook: RateBookUseCase,
      ) =>
        new UseCaseDemoLibrary(catalog, uow, {
          addOwnedBook,
          addWantedBook,
          saveReading,
          rateBook,
        }),
      inject: [
        CatalogRepository,
        UnitOfWork,
        AddOwnedBookUseCase,
        AddWantedBookUseCase,
        SaveReadingUseCase,
        RateBookUseCase,
      ],
    },
    {
      provide: StartDemoUseCase,
      useFactory: (accounts: DemoAccounts, library: DemoLibrary, clock: Clock) =>
        new StartDemoUseCase(accounts, library, clock),
      inject: [DemoAccounts, DemoLibrary, Clock],
    },
    {
      provide: CloseExpiredDemosUseCase,
      useFactory: (accounts: DemoAccounts, clock: Clock) =>
        new CloseExpiredDemosUseCase(accounts, clock),
      inject: [DemoAccounts, Clock],
    },
    {
      provide: InvitationRepository,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyInvitationRepository(uow),
      inject: [KyselyUnitOfWork],
    },
    { provide: InvitationSecrets, useValue: new CryptoInvitationSecrets() },
    {
      provide: SignUps,
      useFactory: (auth: Auth) => new BetterAuthSignUps(auth),
      inject: [AUTH],
    },
    {
      provide: CreateInvitationUseCase,
      useFactory: (
        invitations: InvitationRepository,
        secrets: InvitationSecrets,
        uow: UnitOfWork,
        clock: Clock,
      ) => new CreateInvitationUseCase(invitations, secrets, uow, clock),
      inject: [InvitationRepository, InvitationSecrets, UnitOfWork, Clock],
    },
    {
      provide: GetInvitationAllowanceQuery,
      useFactory: (invitations: InvitationRepository, clock: Clock) =>
        new GetInvitationAllowanceQuery(invitations, clock),
      inject: [InvitationRepository, Clock],
    },
    {
      provide: CheckInvitationQuery,
      useFactory: (invitations: InvitationRepository, secrets: InvitationSecrets, clock: Clock) =>
        new CheckInvitationQuery(invitations, secrets, clock),
      inject: [InvitationRepository, InvitationSecrets, Clock],
    },
    {
      provide: SignUpWithInvitationUseCase,
      useFactory: (
        invitations: InvitationRepository,
        secrets: InvitationSecrets,
        signUps: SignUps,
        clock: Clock,
      ) => new SignUpWithInvitationUseCase(invitations, secrets, signUps, clock),
      inject: [InvitationRepository, InvitationSecrets, SignUps, Clock],
    },
    {
      provide: DeleteExpiredInvitationsUseCase,
      useFactory: (invitations: InvitationRepository, clock: Clock) =>
        new DeleteExpiredInvitationsUseCase(invitations, clock),
      inject: [InvitationRepository, Clock],
    },
  ],
  exports: [CloseExpiredDemosUseCase, DeleteExpiredInvitationsUseCase],
})
export class AccountModule {}
