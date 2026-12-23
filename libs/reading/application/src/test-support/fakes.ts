import type { Nullish } from '@owned/custom-types';
import { Clock } from '@owned/domain-driven-design-application';
import type { ReaderProfile, ReadingGoal, SharedRating } from '@owned/reading-domain';
import type { UserId } from '@owned/shared-kernel';

import { EditionDetailsRequests } from '../ports/edition-details-requests';
import {
  PublicProfileReader,
  type PublicReader,
  type RatedBook,
  type ReaderBooks,
} from '../ports/public-profile-reader';
import { ReaderProfileRepository } from '../ports/reader-profile.repository';
import { ReadingGoals } from '../ports/reading-goals';
import { type ReportableReview, type ReviewReport, ReviewReports } from '../ports/review-reports';
import { ReviewVotes, type VotableReview } from '../ports/review-votes';
import {
  type YearCount,
  YearInReviewReader,
  type YearReadingRecord,
} from '../ports/year-in-review-reader';

export class InMemoryReaderProfiles extends ReaderProfileRepository {
  readonly saved = new Map<string, ReaderProfile>();

  async find(userId: UserId): Promise<Nullish<ReaderProfile>> {
    return this.saved.get(userId.toPrimitives());
  }

  async save(profile: ReaderProfile): Promise<void> {
    this.saved.set(profile.userId.toPrimitives(), profile);
  }
}

export class InMemoryPublicProfileReader extends PublicProfileReader {
  readonly readers: PublicReader[] = [];
  readonly books = new Map<string, ReaderBooks>();

  async findReader(username: string): Promise<Nullish<PublicReader>> {
    return this.readers.find(reader => reader.username === username);
  }

  readonly sharedRatings: SharedRating<RatedBook>[] = [];

  async findSharedRatings(): Promise<SharedRating<RatedBook>[]> {
    return this.sharedRatings;
  }

  async findBooks(userId: UserId): Promise<ReaderBooks> {
    return (
      this.books.get(userId.toPrimitives()) ?? {
        ownedCount: 0,
        readCount: 0,
        reading: [],
        read: [],
      }
    );
  }
}

export class InMemoryYearInReviewReader extends YearInReviewReader {
  readonly readings: YearReadingRecord[] = [];
  readonly counts: YearCount[] = [];
  added = 0;
  undated = 0;

  async findReadings(_: UserId, year: number): Promise<YearReadingRecord[]> {
    return this.readings.filter(({ finishedOn }) => finishedOn.startsWith(String(year)));
  }

  async countByYear(): Promise<YearCount[]> {
    return this.counts;
  }

  async countAdded(): Promise<number> {
    return this.added;
  }

  async countUndated(): Promise<number> {
    return this.undated;
  }
}

export class RecordedEditionDetailsRequests extends EditionDetailsRequests {
  readonly requested: string[][] = [];

  async request(isbns: readonly string[]): Promise<void> {
    this.requested.push([...isbns]);
  }
}

export class InMemoryReviewReports extends ReviewReports {
  readonly reviews = new Map<string, ReportableReview>();
  readonly reports: ReviewReport[] = [];

  async findReportable(reviewId: string): Promise<ReportableReview | undefined> {
    return this.reviews.get(reviewId);
  }

  async save(report: ReviewReport): Promise<boolean> {
    if (
      !this.reports.some(
        ({ reviewId, reporterId }) =>
          reviewId === report.reviewId && reporterId === report.reporterId,
      )
    ) {
      this.reports.push(report);

      return true;
    }

    return false;
  }
}

export class InMemoryReviewVotes extends ReviewVotes {
  readonly reviews = new Map<string, VotableReview>();
  readonly votes = new Set<string>();

  async findVotable(reviewId: string): Promise<VotableReview | undefined> {
    return this.reviews.get(reviewId);
  }

  async vote(reviewId: string, voterId: string): Promise<boolean> {
    const key = `${reviewId}>${voterId}`;
    const isNew = !this.votes.has(key);
    this.votes.add(key);

    return isNew;
  }

  async unvote(reviewId: string, voterId: string): Promise<boolean> {
    return this.votes.delete(`${reviewId}>${voterId}`);
  }
}

export class InMemoryReadingGoals extends ReadingGoals {
  readonly goals = new Map<string, ReadingGoal>();
  readonly finished = new Map<string, number>();

  async find(userId: UserId, year: number): Promise<ReadingGoal | undefined> {
    return this.goals.get(`${userId.toPrimitives()}:${year}`);
  }

  async save(userId: UserId, year: number, goal: ReadingGoal): Promise<void> {
    this.goals.set(`${userId.toPrimitives()}:${year}`, goal);
  }

  async remove(userId: UserId, year: number): Promise<void> {
    this.goals.delete(`${userId.toPrimitives()}:${year}`);
  }

  async countFinished(userId: UserId, year: number): Promise<number> {
    return this.finished.get(`${userId.toPrimitives()}:${year}`) ?? 0;
  }
}

export class FixedClock extends Clock {
  constructor(public time = new Date('2026-12-23T10:00:00Z')) {
    super();
  }

  now(): Date {
    return this.time;
  }
}
