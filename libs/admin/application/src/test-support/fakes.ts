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
  CommonEdition,
  CoverChoices,
  CoverFilter,
  CuratedEdition,
  EditionCorrection,
  MergeOutcome,
  SharingFixes,
} from '../ports/catalog-curation';
import { CatalogRefresher, type RefreshedBook } from '../ports/catalog-refresher';
import type {
  CatalogSuggestions,
  NewSuggestion,
  Resolution,
  StoredSuggestion,
} from '../ports/catalog-suggestions';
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

  async setRole(userId: string, role: string): Promise<void> {
    const reader = this.readers.get(userId);
    if (reader) {
      reader.role = role;
    }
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
  readonly privateBooks = new Map<string, { ownerId: string; book: CatalogBookDetail }>();

  add(bookId: string, title: string, editions: string[] = []): void {
    this.books.set(bookId, this.detail(bookId, title, editions));
  }

  addPrivate(ownerId: string, bookId: string, title: string, editions: string[] = []): void {
    this.privateBooks.set(bookId, { ownerId, book: this.detail(bookId, title, editions) });
  }

  async findPrivate(bookId: string, ownerId: string): Promise<CatalogBookDetail | undefined> {
    const found = this.privateBooks.get(bookId);
    return found?.ownerId === ownerId ? found.book : undefined;
  }

  async findCommonEditions(isbns: string[]): Promise<CommonEdition[]> {
    return [...this.books.values()].flatMap(book =>
      book.editions
        .filter(edition => isbns.includes(edition.isbn))
        .map(edition => ({ isbn: edition.isbn, bookId: book.bookId, bookTitle: book.title })),
    );
  }

  async share(bookId: string, ownerId: string, { book, editions }: SharingFixes): Promise<void> {
    const found = this.privateBooks.get(bookId);
    if (found?.ownerId !== ownerId) {
      return;
    }
    this.privateBooks.delete(bookId);
    this.books.set(bookId, {
      ...found.book,
      ...book,
      editions: found.book.editions.map(edition => {
        const { isbn: _isbn, ...fix } = editions.find(({ isbn }) => isbn === edition.isbn) ?? {
          isbn: '',
        };
        return { ...edition, ...fix };
      }),
    });
  }

  private detail(bookId: string, title: string, editions: string[]): CatalogBookDetail {
    return {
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
        isCoverBorrowed: false,
        isCoverChosen: false,
        ownerCount: 0,
      })),
    };
  }

  readonly searches: string[] = [];
  readonly coverFilters: (CoverFilter | undefined)[] = [];
  private readonly automaticCovers = new Map<
    string,
    { coverUrl: string | null; isCoverBorrowed: boolean }
  >();

  setCover(
    isbn: string,
    coverUrl: string | null,
    details: { language?: string; publishedYear?: number; isCoverBorrowed?: boolean } = {},
  ): void {
    this.updateEdition(isbn, edition => ({
      ...edition,
      coverUrl,
      language: details.language ?? edition.language,
      publishedYear: details.publishedYear ?? edition.publishedYear,
      isCoverBorrowed: details.isCoverBorrowed ?? false,
    }));
  }

  async findCoverChoices(isbn: string): Promise<CoverChoices | undefined> {
    const book = [...this.books.values()].find(({ editions }) =>
      editions.some(edition => edition.isbn === isbn),
    );
    const edition = book?.editions.find(candidate => candidate.isbn === isbn);

    if (!book || !edition) {
      return undefined;
    }

    return {
      isbn,
      language: edition.language,
      coverUrl: edition.coverUrl,
      isCoverChosen: edition.isCoverChosen,
      lenders: book.editions.flatMap(other => {
        const automatic = this.automaticCovers.get(other.isbn);
        const own = other.isCoverChosen
          ? automatic && !automatic.isCoverBorrowed && automatic.coverUrl
          : !other.isCoverBorrowed && other.coverUrl;

        return other.isbn !== isbn && own
          ? [
              {
                isbn: other.isbn,
                title: other.title,
                publisher: other.publisher,
                publishedYear: other.publishedYear,
                language: other.language,
                coverUrl: own,
              },
            ]
          : [];
      }),
    };
  }

  async chooseCover(isbn: string, coverUrl: string): Promise<void> {
    this.updateEdition(isbn, edition => {
      if (!edition.isCoverChosen) {
        this.automaticCovers.set(isbn, {
          coverUrl: edition.coverUrl,
          isCoverBorrowed: edition.isCoverBorrowed,
        });
      }

      return { ...edition, coverUrl, isCoverBorrowed: true, isCoverChosen: true };
    });
  }

  async restoreCover(isbn: string): Promise<boolean> {
    const automatic = this.automaticCovers.get(isbn);

    if (!automatic) {
      return false;
    }

    this.automaticCovers.delete(isbn);
    this.updateEdition(isbn, edition => ({ ...edition, ...automatic, isCoverChosen: false }));

    return true;
  }

  private updateEdition(
    isbn: string,
    update: (
      edition: CatalogBookDetail['editions'][number],
    ) => CatalogBookDetail['editions'][number],
  ): void {
    for (const book of this.books.values()) {
      book.editions = book.editions.map(edition =>
        edition.isbn === isbn ? update(edition) : edition,
      );
    }
  }

  async search(search = '', cover?: CoverFilter): Promise<Page<CatalogBookRow>> {
    this.searches.push(search);
    this.coverFilters.push(cover);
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
    return book && { isbn, bookId: book.bookId, bookTitle: book.title };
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

export class InMemoryCatalogSuggestions implements CatalogSuggestions {
  readonly stored: (StoredSuggestion & { resolution?: Resolution })[] = [];
  private nextId = 1;

  constructor(private readonly clock: Clock = new FixedClock()) {}

  async save(suggestion: NewSuggestion): Promise<string> {
    const found = this.pendingFor(suggestion.userId, suggestion.bookId, suggestion.isbn);
    const id = found?.id ?? `s${this.nextId++}`;

    if (found) {
      this.stored.splice(this.stored.indexOf(found), 1);
    }
    this.stored.push({
      ...suggestion,
      id,
      username: suggestion.userId,
      bookTitle: suggestion.bookId,
      createdAt: this.clock.now(),
    });

    return id;
  }

  async findPending(id: string): Promise<StoredSuggestion | undefined> {
    return this.stored.find(suggestion => suggestion.id === id && !suggestion.resolution);
  }

  async pendingOf(userId: string, bookId: string): Promise<StoredSuggestion[]> {
    return this.stored.filter(
      suggestion =>
        suggestion.userId === userId && suggestion.bookId === bookId && !suggestion.resolution,
    );
  }

  async countPendingBy(userId: string): Promise<number> {
    return this.stored.filter(({ userId: id, resolution }) => id === userId && !resolution).length;
  }

  async hasPending(userId: string, bookId: string, isbn?: string): Promise<boolean> {
    return this.pendingFor(userId, bookId, isbn) !== undefined;
  }

  async pending({ offset, limit }: PageRequest): Promise<Page<StoredSuggestion>> {
    const rows = this.stored.filter(({ resolution }) => !resolution);

    return { rows: rows.slice(offset, offset + limit), total: rows.length };
  }

  async countPending(): Promise<number> {
    return this.stored.filter(({ resolution }) => !resolution).length;
  }

  async resolve(id: string, resolution: Resolution): Promise<void> {
    const found = this.stored.find(suggestion => suggestion.id === id);
    if (found) {
      found.resolution = resolution;
    }
  }

  async withdraw(id: string, userId: string): Promise<boolean> {
    const found = this.stored.find(
      suggestion => suggestion.id === id && suggestion.userId === userId && !suggestion.resolution,
    );
    if (found) {
      this.stored.splice(this.stored.indexOf(found), 1);
    }
    return found !== undefined;
  }

  async forgetResolvedBefore(date: Date): Promise<number> {
    const old = this.stored.filter(({ resolution }) => resolution && resolution.at < date);
    for (const suggestion of old) {
      this.stored.splice(this.stored.indexOf(suggestion), 1);
    }
    return old.length;
  }

  private pendingFor(userId: string, bookId: string, isbn?: string) {
    return this.stored.find(
      suggestion =>
        suggestion.userId === userId &&
        suggestion.bookId === bookId &&
        suggestion.isbn === isbn &&
        !suggestion.resolution,
    );
  }
}

export class FakeCatalogRefresher extends CatalogRefresher {
  readonly refreshed: [string, string][] = [];
  error: Error | undefined;
  result: RefreshedBook = { descriptions: [], editionCount: 0 };

  readonly listed: [string, string][] = [];

  async refreshBook(bookId: string, adminId: string): Promise<RefreshedBook> {
    if (this.error) {
      throw this.error;
    }
    this.refreshed.push([bookId, adminId]);
    return this.result;
  }

  async listEditions(bookId: string, adminId: string): Promise<void> {
    this.listed.push([bookId, adminId]);
  }
}
