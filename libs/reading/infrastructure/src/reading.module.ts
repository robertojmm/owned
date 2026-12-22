import { Module } from '@nestjs/common';

import type { Database } from '@owned/database';
import { Clock, UnitOfWork } from '@owned/domain-driven-design-application';
import { KyselyUnitOfWork, KyselyUnitOfWorkModule } from '@owned/kysely-unit-of-work';
import {
  ChangeReaderProfileUseCase,
  GetPublicProfileQuery,
  GetReaderProfileQuery,
  GetReadingStatsQuery,
  ListReadingsQuery,
  OwnedBooks,
  PublicProfileReader,
  RateBookUseCase,
  ReaderProfileRepository,
  ReadingRepository,
  ReadingStatsReader,
  RemoveRatingUseCase,
  RemoveReadingUseCase,
  SaveReadingUseCase,
} from '@owned/reading-application';
import { ReadingJournal, SyncJournalModule } from '@owned/sync-journal';
import { SystemClockModule } from '@owned/system-clock';

import { PublicProfileController } from './http/public-profile.controller';
import { ReaderProfileController } from './http/reader-profile.controller';
import { ReadingController } from './http/reading.controller';
import { KyselyOwnedBooks } from './persistence/kysely-owned-books';
import { KyselyPublicProfileReader } from './persistence/kysely-public-profile-reader';
import { KyselyReaderProfileRepository } from './persistence/kysely-reader-profile.repository';
import { KyselyReadingRepository } from './persistence/kysely-reading.repository';
import { KyselyReadingStatsReader } from './persistence/kysely-reading-stats-reader';

@Module({
  imports: [KyselyUnitOfWorkModule, SyncJournalModule, SystemClockModule],
  controllers: [ReadingController, ReaderProfileController, PublicProfileController],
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
      useFactory: (readers: PublicProfileReader, profiles: ReaderProfileRepository) =>
        new GetPublicProfileQuery(readers, profiles),
      inject: [PublicProfileReader, ReaderProfileRepository],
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
