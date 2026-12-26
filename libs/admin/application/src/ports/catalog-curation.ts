import type { Page, PageRequest } from './admin-reports';

export interface CatalogBookRow {
  bookId: string;
  title: string;
  authors: string[];
  isFromOpenLibrary: boolean;
  editionCount: number;
  ownerCount: number;
  wisherCount: number;
  readerCount: number;
}

export interface CatalogEditionRow {
  isbn: string;
  title: string;
  subtitle: string | null;
  publisher: string | null;
  publishedYear: number | null;
  language: string | null;
  coverUrl: string | null;
  isCoverBorrowed: boolean;
  isCoverChosen: boolean;
  ownerCount: number;
}

export interface CatalogBookDetail extends CatalogBookRow {
  editions: CatalogEditionRow[];
}

export interface CuratedEdition {
  isbn: string;
  bookId: string;
  bookTitle: string;
}

export const COVER_FILTERS = ['missing', 'borrowed', 'chosen'] as const;

export type CoverFilter = (typeof COVER_FILTERS)[number];

export interface CoverLender {
  isbn: string;
  title: string;
  publisher: string | null;
  publishedYear: number | null;
  language: string | null;
  coverUrl: string;
}

export interface CoverChoices {
  isbn: string;
  language: string | null;
  coverUrl: string | null;
  isCoverChosen: boolean;
  lenders: CoverLender[];
}

export interface BookCorrection {
  title: string;
  authors: string[];
}

export interface EditionCorrection {
  title: string;
  subtitle: string | null;
  publisher: string | null;
  publishedYear: number | null;
  language: string | null;
}

export interface CommonEdition {
  isbn: string;
  bookId: string;
  bookTitle: string;
}

export interface EditionFix extends EditionCorrection {
  isbn: string;
}

export interface SharingFixes {
  book?: BookCorrection;
  editions: EditionFix[];
}

export interface MergeOutcome {
  editionCount: number;
  readerCount: number;
}

export abstract class CatalogCuration {
  abstract search(
    search: string,
    cover: CoverFilter | undefined,
    page: PageRequest,
  ): Promise<Page<CatalogBookRow>>;
  abstract find(bookId: string): Promise<CatalogBookDetail | undefined>;
  abstract findEdition(isbn: string): Promise<CuratedEdition | undefined>;
  abstract correctBook(bookId: string, correction: BookCorrection): Promise<void>;
  abstract correctEdition(isbn: string, correction: EditionCorrection): Promise<void>;
  abstract findCoverChoices(isbn: string): Promise<CoverChoices | undefined>;
  abstract chooseCover(isbn: string, coverUrl: string, chosenAt: Date): Promise<void>;
  abstract restoreCover(isbn: string): Promise<boolean>;
  abstract merge(keptBookId: string, goneBookId: string): Promise<MergeOutcome>;
  abstract findPrivate(bookId: string, ownerId: string): Promise<CatalogBookDetail | undefined>;
  abstract findCommonEditions(isbns: string[]): Promise<CommonEdition[]>;
  abstract share(bookId: string, ownerId: string, fixes: SharingFixes): Promise<void>;
}
