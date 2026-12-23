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
import type {
  BookCorrection,
  CatalogBookDetail,
  CatalogBookRow,
  CatalogCuration,
  CuratedEdition,
  EditionCorrection,
  MergeOutcome,
} from '../ports/catalog-curation';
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

export class InMemoryCatalogCuration implements CatalogCuration {
  readonly books = new Map<string, CatalogBookDetail>();
  readonly merges: [string, string][] = [];

  add(bookId: string, title: string, editions: string[] = []): void {
    this.books.set(bookId, {
      bookId,
      title,
      authors: ['Someone'],
      isFromOpenLibrary: true,
      editionCount: editions.length,
      ownerCount: 0,
      wisherCount: 0,
      readerCount: 0,
      editions: editions.map(isbn => ({
        isbn,
        title,
        subtitle: null,
        publisher: null,
        publishedYear: null,
        language: null,
        coverUrl: null,
        ownerCount: 0,
      })),
    });
  }

  async search(): Promise<Page<CatalogBookRow>> {
    const rows = [...this.books.values()];
    return { rows, total: rows.length };
  }

  async find(bookId: string): Promise<CatalogBookDetail | undefined> {
    return this.books.get(bookId);
  }

  async findEdition(isbn: string): Promise<CuratedEdition | undefined> {
    const book = [...this.books.values()].find(({ editions }) =>
      editions.some(edition => edition.isbn === isbn),
    );
    return book && { isbn, bookTitle: book.title };
  }

  async correctBook(bookId: string, correction: BookCorrection): Promise<void> {
    const book = this.books.get(bookId);
    if (book) {
      this.books.set(bookId, { ...book, ...correction });
    }
  }

  async correctEdition(isbn: string, correction: EditionCorrection): Promise<void> {
    for (const book of this.books.values()) {
      book.editions = book.editions.map(edition =>
        edition.isbn === isbn ? { ...edition, ...correction } : edition,
      );
    }
  }

  async merge(keptBookId: string, goneBookId: string): Promise<MergeOutcome> {
    const kept = this.books.get(keptBookId);
    const gone = this.books.get(goneBookId);
    this.merges.push([keptBookId, goneBookId]);
    if (kept && gone) {
      kept.editions.push(...gone.editions);
      this.books.delete(goneBookId);
    }
    return { editionCount: gone?.editions.length ?? 0, readerCount: 0 };
  }
}
