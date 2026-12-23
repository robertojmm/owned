import { Module } from '@nestjs/common';

import type { Database } from '@owned/database';
import { Clock, UnitOfWork } from '@owned/domain-driven-design-application';
import { JobQueue } from '@owned/job-queue';
import { KyselyUnitOfWork, KyselyUnitOfWorkModule } from '@owned/kysely-unit-of-work';
import { Notifier } from '@owned/notifications-application';
import {
  BookReadersReader,
  ChangeReaderProfileUseCase,
  EditionDetailsRequests,
  GetBookReadersQuery,
  GetBookReviewsQuery,
  GetPublicProfileQuery,
  GetReaderProfileQuery,
  GetReadingGoalQuery,
  GetReadingStatsQuery,
  GetYearInReviewQuery,
  ListReadingsQuery,
  MarkReviewHelpfulUseCase,
  OwnedBooks,
  PublicProfileReader,
  RateBookUseCase,
  ReaderProfileRepository,
  ReadingGoals,
  ReadingRepository,
  ReadingStatsReader,
  RemoveRatingUseCase,
  RemoveReadingUseCase,
  RemoveReviewUseCase,
  ReportReviewUseCase,
  ReviewReports,
  ReviewRepository,
  ReviewVotes,
  SaveReadingUseCase,
  SetReadingGoalUseCase,
  WriteReviewUseCase,
  YearInReviewReader,
} from '@owned/reading-application';
import { ReadingJournal, SyncJournalModule } from '@owned/sync-journal';
import { SystemClockModule } from '@owned/system-clock';

import { JobEditionDetailsRequests } from './adapters/job-edition-details-requests';
import { PublicProfileController } from './http/public-profile.controller';
import { ReaderProfileController } from './http/reader-profile.controller';
import { ReadingController } from './http/reading.controller';
import { ReadingGoalsController } from './http/reading-goals.controller';
import { ReviewReportsController } from './http/review-reports.controller';
import { KyselyBookReadersReader } from './persistence/kysely-book-readers-reader';
import { KyselyOwnedBooks } from './persistence/kysely-owned-books';
import { KyselyPublicProfileReader } from './persistence/kysely-public-profile-reader';
import { KyselyReaderProfileRepository } from './persistence/kysely-reader-profile.repository';
import { KyselyReadingRepository } from './persistence/kysely-reading.repository';
import { KyselyReadingGoals } from './persistence/kysely-reading-goals';
import { KyselyReadingStatsReader } from './persistence/kysely-reading-stats-reader';
import { KyselyReviewRepository } from './persistence/kysely-review.repository';
import { KyselyReviewReports } from './persistence/kysely-review-reports';
import { KyselyReviewVotes } from './persistence/kysely-review-votes';
import { KyselyYearInReviewReader } from './persistence/kysely-year-in-review-reader';

@Module({
  imports: [KyselyUnitOfWorkModule, SyncJournalModule, SystemClockModule],
  controllers: [
    ReadingController,
    ReaderProfileController,
    PublicProfileController,
    ReviewReportsController,
    ReadingGoalsController,
  ],
  providers: [
    {
      provide: ReadingRepository,
      useFactory: (uow: KyselyUnitOfWork<Database>, journal: ReadingJournal) =>
        new KyselyReadingRepository(uow, journal),
      inject: [KyselyUnitOfWork, ReadingJournal],
    },
    {
      provide: OwnedBooks,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyOwnedBooks(uow),
      inject: [KyselyUnitOfWork],
    },
    {
      provide: ReadingStatsReader,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyReadingStatsReader(uow),
      inject: [KyselyUnitOfWork],
    },
    {
      provide: ReaderProfileRepository,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyReaderProfileRepository(uow),
      inject: [KyselyUnitOfWork],
    },
    {
      provide: PublicProfileReader,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyPublicProfileReader(uow),
      inject: [KyselyUnitOfWork],
    },
    {
      provide: GetReaderProfileQuery,
      useFactory: (profiles: ReaderProfileRepository) => new GetReaderProfileQuery(profiles),
      inject: [ReaderProfileRepository],
    },
    {
      provide: ChangeReaderProfileUseCase,
      useFactory: (profiles: ReaderProfileRepository) => new ChangeReaderProfileUseCase(profiles),
      inject: [ReaderProfileRepository],
    },
    {
      provide: GetPublicProfileQuery,
      useFactory: (
        readers: PublicProfileReader,
        profiles: ReaderProfileRepository,
        goals: ReadingGoals,
        clock: Clock,
      ) => new GetPublicProfileQuery(readers, profiles, goals, clock),
      inject: [PublicProfileReader, ReaderProfileRepository, ReadingGoals, Clock],
    },
    {
      provide: ReadingGoals,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyReadingGoals(uow),
      inject: [KyselyUnitOfWork],
    },
    {
      provide: GetReadingGoalQuery,
      useFactory: (goals: ReadingGoals) => new GetReadingGoalQuery(goals),
      inject: [ReadingGoals],
    },
    {
      provide: SetReadingGoalUseCase,
      useFactory: (goals: ReadingGoals, clock: Clock) => new SetReadingGoalUseCase(goals, clock),
      inject: [ReadingGoals, Clock],
    },
    {
      provide: YearInReviewReader,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyYearInReviewReader(uow),
      inject: [KyselyUnitOfWork],
    },
    {
      provide: EditionDetailsRequests,
      useFactory: (jobs: JobQueue) => new JobEditionDetailsRequests(jobs),
      inject: [JobQueue],
    },
    {
      provide: GetYearInReviewQuery,
      useFactory: (
        readers: PublicProfileReader,
        profiles: ReaderProfileRepository,
        years: YearInReviewReader,
        editionDetails: EditionDetailsRequests,
        goals: ReadingGoals,
      ) => new GetYearInReviewQuery(readers, profiles, years, editionDetails, goals),
      inject: [
        PublicProfileReader,
        ReaderProfileRepository,
        YearInReviewReader,
        EditionDetailsRequests,
        ReadingGoals,
      ],
    },
    {
      provide: ReviewRepository,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyReviewRepository(uow),
      inject: [KyselyUnitOfWork],
    },
    {
      provide: ReviewReports,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyReviewReports(uow),
      inject: [KyselyUnitOfWork],
    },
    {
      provide: ReportReviewUseCase,
      useFactory: (reports: ReviewReports, notifier: Notifier) =>
        new ReportReviewUseCase(reports, notifier),
      inject: [ReviewReports, Notifier],
    },
    {
      provide: ReviewVotes,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyReviewVotes(uow),
      inject: [KyselyUnitOfWork],
    },
    {
      provide: MarkReviewHelpfulUseCase,
      useFactory: (votes: ReviewVotes, notifier: Notifier) =>
        new MarkReviewHelpfulUseCase(votes, notifier),
      inject: [ReviewVotes, Notifier],
    },
    {
      provide: BookReadersReader,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyBookReadersReader(uow),
      inject: [KyselyUnitOfWork],
    },
    {
      provide: GetBookReadersQuery,
      useFactory: (readers: BookReadersReader) => new GetBookReadersQuery(readers),
      inject: [BookReadersReader],
    },
    {
      provide: GetBookReviewsQuery,
      useFactory: (readers: BookReadersReader, reviews: ReviewRepository) =>
        new GetBookReviewsQuery(readers, reviews),
      inject: [BookReadersReader, ReviewRepository],
    },
    {
      provide: WriteReviewUseCase,
      useFactory: (
        reviews: ReviewRepository,
        readings: ReadingRepository,
        ownedBooks: OwnedBooks,
        uow: UnitOfWork,
      ) => new WriteReviewUseCase(reviews, readings, ownedBooks, uow),
      inject: [ReviewRepository, ReadingRepository, OwnedBooks, UnitOfWork],
    },
    {
      provide: RemoveReviewUseCase,
      useFactory: (reviews: ReviewRepository) => new RemoveReviewUseCase(reviews),
      inject: [ReviewRepository],
    },
    {
      provide: ListReadingsQuery,
      useFactory: (readings: ReadingRepository) => new ListReadingsQuery(readings),
      inject: [ReadingRepository],
    },
    {
      provide: GetReadingStatsQuery,
      useFactory: (stats: ReadingStatsReader) => new GetReadingStatsQuery(stats),
      inject: [ReadingStatsReader],
    },
    {
      provide: SaveReadingUseCase,
      useFactory: (
        readings: ReadingRepository,
        ownedBooks: OwnedBooks,
        uow: UnitOfWork,
        clock: Clock,
      ) => new SaveReadingUseCase(readings, ownedBooks, uow, clock),
      inject: [ReadingRepository, OwnedBooks, UnitOfWork, Clock],
    },
    {
      provide: RemoveReadingUseCase,
      useFactory: (readings: ReadingRepository, uow: UnitOfWork) =>
        new RemoveReadingUseCase(readings, uow),
      inject: [ReadingRepository, UnitOfWork],
    },
    {
      provide: RateBookUseCase,
      useFactory: (readings: ReadingRepository, ownedBooks: OwnedBooks, uow: UnitOfWork) =>
        new RateBookUseCase(readings, ownedBooks, uow),
      inject: [ReadingRepository, OwnedBooks, UnitOfWork],
    },
    {
      provide: RemoveRatingUseCase,
      useFactory: (readings: ReadingRepository, uow: UnitOfWork) =>
        new RemoveRatingUseCase(readings, uow),
      inject: [ReadingRepository, UnitOfWork],
    },
  ],
  exports: [RateBookUseCase, RemoveRatingUseCase, RemoveReadingUseCase, SaveReadingUseCase],
})
export class ReadingModule {}
