import { Module } from '@nestjs/common';

import {
  AdminLog,
  AdminReports,
  BanReaderUseCase,
  CatalogCuration,
  CloseReaderSessionsUseCase,
  CorrectBookUseCase,
  CorrectEditionUseCase,
  CountPendingReportsQuery,
  DismissReportsUseCase,
  GetCatalogBookQuery,
  GetOverviewQuery,
  ListReadersQuery,
  ListReportedReviewsQuery,
  ListReviewsQuery,
  ManagedReaders,
  MergeBooksUseCase,
  ModeratedReviews,
  RemoveReaderUseCase,
  SearchCatalogQuery,
  TakeDownReviewUseCase,
  UnbanReaderUseCase,
} from '@owned/admin-application';
import { AUTH, type Auth } from '@owned/auth';
import type { Database } from '@owned/database';
import { Clock } from '@owned/domain-driven-design-application';
import { KyselyUnitOfWork, KyselyUnitOfWorkModule } from '@owned/kysely-unit-of-work';
import { Notifier } from '@owned/notifications-application';
import { EntryJournal, ReadingJournal, SyncJournalModule } from '@owned/sync-journal';
import { SystemClockModule } from '@owned/system-clock';

import { BetterAuthManagedReaders } from './adapters/better-auth-managed-readers';
import { AdminController } from './http/admin.controller';
import { AdminCatalogController } from './http/admin-catalog.controller';
import { KyselyAdminLog } from './persistence/kysely-admin-log';
import { KyselyAdminReports } from './persistence/kysely-admin-reports';
import { KyselyCatalogCuration } from './persistence/kysely-catalog-curation';
import { KyselyModeratedReviews } from './persistence/kysely-moderated-reviews';

const withReaders = (UseCase: new (readers: ManagedReaders, log: AdminLog) => unknown) => ({
  provide: UseCase,
  useFactory: (readers: ManagedReaders, log: AdminLog) => new UseCase(readers, log),
  inject: [ManagedReaders, AdminLog],
});

const withCatalog = (UseCase: new (catalog: CatalogCuration, log: AdminLog) => unknown) => ({
  provide: UseCase,
  useFactory: (catalog: CatalogCuration, log: AdminLog) => new UseCase(catalog, log),
  inject: [CatalogCuration, AdminLog],
});

@Module({
  imports: [KyselyUnitOfWorkModule, SystemClockModule, SyncJournalModule],
  controllers: [AdminController, AdminCatalogController],
  providers: [
    {
      provide: AdminLog,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyAdminLog(uow),
      inject: [KyselyUnitOfWork],
    },
    {
      provide: AdminReports,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyAdminReports(uow),
      inject: [KyselyUnitOfWork],
    },
    {
      provide: ModeratedReviews,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyModeratedReviews(uow),
      inject: [KyselyUnitOfWork],
    },
    {
      provide: ManagedReaders,
      useFactory: (auth: Auth, uow: KyselyUnitOfWork<Database>) =>
        new BetterAuthManagedReaders(auth, uow),
      inject: [AUTH, KyselyUnitOfWork],
    },
    {
      provide: GetOverviewQuery,
      useFactory: (reports: AdminReports, log: AdminLog, clock: Clock) =>
        new GetOverviewQuery(reports, log, clock),
      inject: [AdminReports, AdminLog, Clock],
    },
    {
      provide: ListReadersQuery,
      useFactory: (reports: AdminReports) => new ListReadersQuery(reports),
      inject: [AdminReports],
    },
    {
      provide: ListReportedReviewsQuery,
      useFactory: (reports: AdminReports) => new ListReportedReviewsQuery(reports),
      inject: [AdminReports],
    },
    {
      provide: CountPendingReportsQuery,
      useFactory: (reports: AdminReports) => new CountPendingReportsQuery(reports),
      inject: [AdminReports],
    },
    {
      provide: DismissReportsUseCase,
      useFactory: (reviews: ModeratedReviews, log: AdminLog, clock: Clock) =>
        new DismissReportsUseCase(reviews, log, clock),
      inject: [ModeratedReviews, AdminLog, Clock],
    },
    {
      provide: ListReviewsQuery,
      useFactory: (reports: AdminReports) => new ListReviewsQuery(reports),
      inject: [AdminReports],
    },
    {
      provide: CatalogCuration,
      useFactory: (
        uow: KyselyUnitOfWork<Database>,
        entries: EntryJournal,
        readings: ReadingJournal,
      ) => new KyselyCatalogCuration(uow, entries, readings),
      inject: [KyselyUnitOfWork, EntryJournal, ReadingJournal],
    },
    {
      provide: SearchCatalogQuery,
      useFactory: (catalog: CatalogCuration) => new SearchCatalogQuery(catalog),
      inject: [CatalogCuration],
    },
    {
      provide: GetCatalogBookQuery,
      useFactory: (catalog: CatalogCuration) => new GetCatalogBookQuery(catalog),
      inject: [CatalogCuration],
    },
    withCatalog(CorrectBookUseCase),
    withCatalog(CorrectEditionUseCase),
    withCatalog(MergeBooksUseCase),
    withReaders(BanReaderUseCase),
    withReaders(UnbanReaderUseCase),
    withReaders(CloseReaderSessionsUseCase),
    withReaders(RemoveReaderUseCase),
    {
      provide: TakeDownReviewUseCase,
      useFactory: (reviews: ModeratedReviews, log: AdminLog, notifier: Notifier) =>
        new TakeDownReviewUseCase(reviews, log, notifier),
      inject: [ModeratedReviews, AdminLog, Notifier],
    },
  ],
})
export class AdminModule {}
