import { Module } from '@nestjs/common';

import {
  AdminLog,
  AdminReports,
  BanReaderUseCase,
  CloseReaderSessionsUseCase,
  CountPendingReportsQuery,
  DismissReportsUseCase,
  GetOverviewQuery,
  ListReadersQuery,
  ListReportedReviewsQuery,
  ListReviewsQuery,
  ManagedReaders,
  ModeratedReviews,
  RemoveReaderUseCase,
  TakeDownReviewUseCase,
  UnbanReaderUseCase,
} from '@owned/admin-application';
import { AUTH, type Auth } from '@owned/auth';
import type { Database } from '@owned/database';
import { Clock } from '@owned/domain-driven-design-application';
import { KyselyUnitOfWork, KyselyUnitOfWorkModule } from '@owned/kysely-unit-of-work';
import { SystemClockModule } from '@owned/system-clock';

import { BetterAuthManagedReaders } from './adapters/better-auth-managed-readers';
import { AdminController } from './http/admin.controller';
import { KyselyAdminLog } from './persistence/kysely-admin-log';
import { KyselyAdminReports } from './persistence/kysely-admin-reports';
import { KyselyModeratedReviews } from './persistence/kysely-moderated-reviews';

const withReaders = (UseCase: new (readers: ManagedReaders, log: AdminLog) => unknown) => ({
  provide: UseCase,
  useFactory: (readers: ManagedReaders, log: AdminLog) => new UseCase(readers, log),
  inject: [ManagedReaders, AdminLog],
});

@Module({
  imports: [KyselyUnitOfWorkModule, SystemClockModule],
  controllers: [AdminController],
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
    withReaders(BanReaderUseCase),
    withReaders(UnbanReaderUseCase),
    withReaders(CloseReaderSessionsUseCase),
    withReaders(RemoveReaderUseCase),
    {
      provide: TakeDownReviewUseCase,
      useFactory: (reviews: ModeratedReviews, log: AdminLog) =>
        new TakeDownReviewUseCase(reviews, log),
      inject: [ModeratedReviews, AdminLog],
    },
  ],
})
export class AdminModule {}
