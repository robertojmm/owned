export interface WeekCount {
  weekStart: string;
  count: number;
}

export interface Figures {
  readerCount: number;
  demoCount: number;
  bannedCount: number;
  activeLastWeek: number;
  activeLastMonth: number;
  catalogBookCount: number;
  pendingBookCount: number;
  publicProfileCount: number;
  reviewCount: number;
  pendingReportCount: number;
}

export interface ReaderRow {
  userId: string;
  username: string;
  name: string;
  role: string;
  isBanned: boolean;
  banReason: string | null;
  createdAt: Date;
  lastActiveAt: Date | null;
  isPublic: boolean;
  ownedCount: number;
  readCount: number;
  reviewCount: number;
}

export interface ReviewRow {
  userId: string;
  username: string;
  isBanned: boolean;
  bookId: string;
  bookTitle: string;
  text: string;
  hasSpoilers: boolean;
  writtenAt: Date;
}

export interface ReportRow {
  reporterName: string;
  reason: string;
  detail: string | null;
  reportedAt: Date;
}

export interface ReportedReviewRow extends ReviewRow {
  reviewId: string;
  reports: ReportRow[];
}

export interface Page<Row> {
  rows: Row[];
  total: number;
}

export interface PageRequest {
  offset: number;
  limit: number;
}

export abstract class AdminReports {
  abstract figures(now: Date): Promise<Figures>;
  abstract signUpsByWeek(since: Date): Promise<WeekCount[]>;
  abstract readers(search: string, page: PageRequest): Promise<Page<ReaderRow>>;
  abstract reviews(page: PageRequest): Promise<Page<ReviewRow>>;
  abstract reportedReviews(page: PageRequest): Promise<Page<ReportedReviewRow>>;
  abstract pendingReportCount(): Promise<number>;
}
