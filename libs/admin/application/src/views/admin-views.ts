import type { AdminActionName } from '../ports/admin-log';
import type { Figures, ReportedReviewRow, ReviewRow, WeekCount } from '../ports/admin-reports';
import type { CatalogBookRow, CatalogEditionRow } from '../ports/catalog-curation';

export interface AdminActionView {
  id: string;
  adminName: string;
  action: AdminActionName;
  targetName: string;
  detail?: string;
  createdAt: string;
}

export interface OverviewView extends Figures {
  signUps: WeekCount[];
  latestActions: AdminActionView[];
}

export interface ReaderView {
  userId: string;
  username: string;
  name: string;
  isAdmin: boolean;
  isReviewer: boolean;
  isBanned: boolean;
  banReason?: string;
  createdAt: string;
  lastActiveAt?: string;
  isPublic: boolean;
  ownedCount: number;
  readCount: number;
  reviewCount: number;
}

export interface ReviewView extends Omit<ReviewRow, 'writtenAt'> {
  writtenAt: string;
}

export interface ReportedReviewView extends Omit<ReportedReviewRow, 'writtenAt' | 'reports'> {
  writtenAt: string;
  reports: { reporterName: string; reason: string; detail?: string; reportedAt: string }[];
}

export interface PageView<Item> {
  items: Item[];
  total: number;
  page: number;
  pageSize: number;
}

export type CatalogBookView = CatalogBookRow;

export interface CatalogEditionView
  extends Omit<
    CatalogEditionRow,
    'subtitle' | 'publisher' | 'publishedYear' | 'language' | 'coverUrl'
  > {
  subtitle?: string;
  publisher?: string;
  publishedYear?: number;
  language?: string;
  coverUrl?: string;
}

export interface CatalogBookDetailView extends CatalogBookRow {
  editions: CatalogEditionView[];
}

export interface CoverLenderView {
  isbn: string;
  title: string;
  publisher?: string;
  publishedYear?: number;
  language?: string;
  coverUrl: string;
}

export interface CoverChoicesView {
  coverUrl?: string;
  isCoverChosen: boolean;
  lenders: CoverLenderView[];
}
