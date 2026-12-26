import { Module } from '@nestjs/common';

import {
  AcceptSuggestionUseCase,
  AdminLog,
  AdminReports,
  BanReaderUseCase,
  CatalogCuration,
  CatalogRefresher,
  CatalogSuggestions,
  CheckSharingQuery,
  ChooseCoverUseCase,
  CloseReaderSessionsUseCase,
  CorrectBookUseCase,
  CorrectEditionUseCase,
  CountPendingReportsQuery,
  CountPendingSuggestionsQuery,
  DismissReportsUseCase,
  ForgetResolvedSuggestionsUseCase,
  GetCatalogBookQuery,
  GetOverviewQuery,
  ListCoverChoicesQuery,
  ListMySuggestionsQuery,
  ListReadersQuery,
  ListReportedReviewsQuery,
  ListReviewsQuery,
  ListSuggestionsQuery,
  ManagedReaders,
  MergeBooksUseCase,
  ModeratedReviews,
  ProposeBookUseCase,
  RefreshBookUseCase,
  RejectSuggestionUseCase,
  RemoveReaderUseCase,
  RestoreCoverUseCase,
  SearchCatalogQuery,
  SetReviewerUseCase,
  SuggestChangeUseCase,
  TakeDownReviewUseCase,
  UnbanReaderUseCase,
  WithdrawSuggestionUseCase,
} from '@owned/admin-application';
import { AUTH, type Auth } from '@owned/auth';
import { ListEditionsUseCase, RefreshBookInformationUseCase } from '@owned/catalog-application';
import { CatalogModule } from '@owned/catalog-infrastructure';
import type { Database } from '@owned/database';
import { Clock } from '@owned/domain-driven-design-application';
import { KyselyUnitOfWork, KyselyUnitOfWorkModule } from '@owned/kysely-unit-of-work';
import { Notifier } from '@owned/notifications-application';
import { EntryJournal, ReadingJournal, SyncJournalModule } from '@owned/sync-journal';
import { SystemClockModule } from '@owned/system-clock';

import { BetterAuthManagedReaders } from './adapters/better-auth-managed-readers';
import { UseCaseCatalogRefresher } from './adapters/use-case-catalog-refresher';
import { AdminController } from './http/admin.controller';
import { AdminCatalogController } from './http/admin-catalog.controller';
import { CurationController } from './http/curation.controller';
import { KyselyAdminLog } from './persistence/kysely-admin-log';
import { KyselyAdminReports } from './persistence/kysely-admin-reports';
import { KyselyCatalogCuration } from './persistence/kysely-catalog-curation';
import { KyselyCatalogSuggestions } from './persistence/kysely-catalog-suggestions';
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
  imports: [KyselyUnitOfWorkModule, SystemClockModule, SyncJournalModule, CatalogModule],
  controllers: [AdminController, AdminCatalogController, CurationController],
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
    {
      provide: ListCoverChoicesQuery,
      useFactory: (catalog: CatalogCuration, refresher: CatalogRefresher) =>
        new ListCoverChoicesQuery(catalog, refresher),
      inject: [CatalogCuration, CatalogRefresher],
    },
    {
      provide: ChooseCoverUseCase,
      useFactory: (catalog: CatalogCuration, log: AdminLog, clock: Clock) =>
        new ChooseCoverUseCase(catalog, log, clock),
      inject: [CatalogCuration, AdminLog, Clock],
    },
    withCatalog(RestoreCoverUseCase),
    {
      provide: CatalogRefresher,
      useFactory: (refresh: RefreshBookInformationUseCase, editions: ListEditionsUseCase) =>
        new UseCaseCatalogRefresher(refresh, editions),
      inject: [RefreshBookInformationUseCase, ListEditionsUseCase],
    },
    {
      provide: RefreshBookUseCase,
      useFactory: (catalog: CatalogCuration, refresher: CatalogRefresher, log: AdminLog) =>
        new RefreshBookUseCase(catalog, refresher, log),
      inject: [CatalogCuration, CatalogRefresher, AdminLog],
    },
    withReaders(BanReaderUseCase),
    withReaders(UnbanReaderUseCase),
    withReaders(SetReviewerUseCase),
    withReaders(CloseReaderSessionsUseCase),
    withReaders(RemoveReaderUseCase),
    {
      provide: CatalogSuggestions,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyCatalogSuggestions(uow),
      inject: [KyselyUnitOfWork],
    },
    {
      provide: SuggestChangeUseCase,
      useFactory: (suggestions: CatalogSuggestions, catalog: CatalogCuration, notifier: Notifier) =>
        new SuggestChangeUseCase(suggestions, catalog, notifier),
      inject: [CatalogSuggestions, CatalogCuration, Notifier],
    },
    {
      provide: ProposeBookUseCase,
      useFactory: (suggestions: CatalogSuggestions, catalog: CatalogCuration, notifier: Notifier) =>
        new ProposeBookUseCase(suggestions, catalog, notifier),
      inject: [CatalogSuggestions, CatalogCuration, Notifier],
    },
    {
      provide: CheckSharingQuery,
      useFactory: (catalog: CatalogCuration) => new CheckSharingQuery(catalog),
      inject: [CatalogCuration],
    },
    {
      provide: WithdrawSuggestionUseCase,
      useFactory: (suggestions: CatalogSuggestions) => new WithdrawSuggestionUseCase(suggestions),
      inject: [CatalogSuggestions],
    },
    {
      provide: ListMySuggestionsQuery,
      useFactory: (suggestions: CatalogSuggestions) => new ListMySuggestionsQuery(suggestions),
      inject: [CatalogSuggestions],
    },
    {
      provide: ListSuggestionsQuery,
      useFactory: (suggestions: CatalogSuggestions, catalog: CatalogCuration) =>
        new ListSuggestionsQuery(suggestions, catalog),
      inject: [CatalogSuggestions, CatalogCuration],
    },
    {
      provide: CountPendingSuggestionsQuery,
      useFactory: (suggestions: CatalogSuggestions) =>
        new CountPendingSuggestionsQuery(suggestions),
      inject: [CatalogSuggestions],
    },
    {
      provide: AcceptSuggestionUseCase,
      useFactory: (
        suggestions: CatalogSuggestions,
        catalog: CatalogCuration,
        log: AdminLog,
        notifier: Notifier,
        clock: Clock,
      ) => new AcceptSuggestionUseCase(suggestions, catalog, log, notifier, clock),
      inject: [CatalogSuggestions, CatalogCuration, AdminLog, Notifier, Clock],
    },
    {
      provide: RejectSuggestionUseCase,
      useFactory: (
        suggestions: CatalogSuggestions,
        log: AdminLog,
        notifier: Notifier,
        clock: Clock,
      ) => new RejectSuggestionUseCase(suggestions, log, notifier, clock),
      inject: [CatalogSuggestions, AdminLog, Notifier, Clock],
    },
    {
      provide: ForgetResolvedSuggestionsUseCase,
      useFactory: (suggestions: CatalogSuggestions, clock: Clock) =>
        new ForgetResolvedSuggestionsUseCase(suggestions, clock),
      inject: [CatalogSuggestions, Clock],
    },
    {
      provide: TakeDownReviewUseCase,
      useFactory: (reviews: ModeratedReviews, log: AdminLog, notifier: Notifier) =>
        new TakeDownReviewUseCase(reviews, log, notifier),
      inject: [ModeratedReviews, AdminLog, Notifier],
    },
  ],
  exports: [ForgetResolvedSuggestionsUseCase],
})
export class AdminModule {}
