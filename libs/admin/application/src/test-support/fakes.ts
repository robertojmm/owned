import { Clock } from '@owned/domain-driven-design-application';

import type { AdminActionEntry, AdminLog, LoggedAdminAction } from '../ports/admin-log';
import type {
  AdminReports,
  Figures,
  Page,
  PageRequest,
  ReaderRow,
  ReportedReviewRow,
  ReviewRow,
  WeekCount,
} from '../ports/admin-reports';
import type { ManagedReader, ManagedReaders } from '../ports/managed-readers';
import type { ModeratedReview, ModeratedReviews } from '../ports/moderated-reviews';

export class FixedClock extends Clock {
  constructor(public time = new Date('2026-12-22T10:00:00Z')) {
    super();
  }

  now(): Date {
    return this.time;
  }
}

export class InMemoryManagedReaders implements ManagedReaders {
  readonly readers = new Map<string, ManagedReader & { banReason?: string | null }>();
  readonly banned = new Set<string>();
  readonly closed: string[] = [];

  add(reader: ManagedReader): void {
    this.readers.set(reader.userId, reader);
  }

  async find(userId: string): Promise<ManagedReader | undefined> {
    return this.readers.get(userId);
  }

  async ban(userId: string, reason: string | null): Promise<void> {
    this.banned.add(userId);
    const reader = this.readers.get(userId);
    if (reader) {
      reader.banReason = reason;
    }
  }

  async unban(userId: string): Promise<void> {
    this.banned.delete(userId);
  }

  async closeSessions(userId: string): Promise<void> {
    this.closed.push(userId);
  }

  async remove(userId: string): Promise<void> {
    this.readers.delete(userId);
  }
}

export class InMemoryModeratedReviews implements ModeratedReviews {
  readonly reviews = new Map<string, ModeratedReview>();
  readonly reported = new Map<string, ModeratedReview>();
  readonly dismissed: { reviewId: string; at: Date }[] = [];

  async findReported(reviewId: string): Promise<ModeratedReview | undefined> {
    return this.reported.get(reviewId);
  }

  async dismissReports(reviewId: string, at: Date): Promise<void> {
    this.reported.delete(reviewId);
    this.dismissed.push({ reviewId, at });
  }

  add(userId: string, bookId: string, review: ModeratedReview): void {
    this.reviews.set(`${userId}/${bookId}`, review);
  }

  async find(userId: string, bookId: string): Promise<ModeratedReview | undefined> {
    return this.reviews.get(`${userId}/${bookId}`);
  }

  async remove(userId: string, bookId: string): Promise<void> {
    this.reviews.delete(`${userId}/${bookId}`);
  }
}

export class InMemoryAdminLog implements AdminLog {
  readonly entries: LoggedAdminAction[] = [];

  async record(entry: AdminActionEntry): Promise<void> {
    this.entries.push({
      ...entry,
      id: String(this.entries.length + 1),
      createdAt: new Date('2026-12-22T10:00:00Z'),
    });
  }

  async latest(limit: number): Promise<LoggedAdminAction[]> {
    return [...this.entries].reverse().slice(0, limit);
  }
}

export class StubAdminReports implements AdminReports {
  figuresGiven: Figures = {
    readerCount: 3,
    demoCount: 1,
    bannedCount: 0,
    activeLastWeek: 2,
    activeLastMonth: 3,
    catalogBookCount: 10,
    pendingBookCount: 1,
    publicProfileCount: 2,
    reviewCount: 4,
    pendingReportCount: 2,
  };
  weeks: WeekCount[] = [];
  readerRows: ReaderRow[] = [];
  reviewRows: ReviewRow[] = [];
  lastSearch?: string;
  lastPage?: PageRequest;
  since?: Date;

  async figures(): Promise<Figures> {
    return this.figuresGiven;
  }

  async signUpsByWeek(since: Date): Promise<WeekCount[]> {
    this.since = since;
    return this.weeks;
  }

  async readers(search: string, page: PageRequest): Promise<Page<ReaderRow>> {
    this.lastSearch = search;
    this.lastPage = page;
    return { rows: this.readerRows, total: this.readerRows.length };
  }

  reportedRows: ReportedReviewRow[] = [];

  async reportedReviews(page: PageRequest): Promise<Page<ReportedReviewRow>> {
    this.lastPage = page;
    return { rows: this.reportedRows, total: this.reportedRows.length };
  }

  async pendingReportCount(): Promise<number> {
    return this.figuresGiven.pendingReportCount;
  }

  async reviews(page: PageRequest): Promise<Page<ReviewRow>> {
    this.lastPage = page;
    return { rows: this.reviewRows, total: this.reviewRows.length };
  }
}
