export interface EditionDetails {
  title: string;
  subtitle?: string;
  publisher?: string;
  publishedYear?: number;
  language?: string;
  coverUrl?: string;
}

export interface Edition extends EditionDetails {
  isbn: string;
  isCoverBorrowed?: boolean;
  book: Book;
}

export interface Book {
  id: string;
  title: string;
  authors: string[];
  isManual: boolean;
  isEditable: boolean;
  isCommon: boolean;
}

export type BookFormat = 'hardcover' | 'paperback' | 'pocket' | 'ebook' | 'audiobook';

export interface DescriptionSource {
  name: 'wikipedia';
  url: string;
  license: string;
  licenseUrl: string;
}

export interface DescriptionOption {
  text: string;
  language: string;
  source?: DescriptionSource;
}

export interface EditionInformation {
  description?: string;
  descriptionLanguage?: string;
  descriptionSource?: DescriptionSource;
  descriptions?: DescriptionOption[];
  firstPublishedYear?: number;
  pageCount?: number;
  format?: BookFormat;
  series?: string;
}

export interface EditionOption extends EditionDetails {
  isbn: string;
  isInLanguage: boolean;
}

export interface BookSource {
  provider: string;
  bookId: string;
}

export interface BookMatch {
  book: {
    id?: string;
    source?: BookSource;
    title: string;
    authors: string[];
  };
  edition: EditionDetails;
  isbn?: string;
}

export interface NewBook {
  title: string;
  authors: string[];
  edition?: {
    isbn: string;
    publisher?: string;
    publishedYear?: number;
  };
}

export type BookKey = { id: string } | BookSource;
