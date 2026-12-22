import type { EditionDetails } from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';
import type { Isbn } from '@owned/shared-kernel';

export interface BookSource {
  provider: string;
  bookId: string;
}

export interface FoundBook {
  source: BookSource;
  title: string;
  authors: readonly string[];
}

export interface BookMatch {
  book: FoundBook;
  edition: EditionDetails;
}

export interface FoundEdition {
  isbn: Isbn;
  details: EditionDetails;
}

export interface FoundBookInformation {
  description?: Nullish<string>;
  firstPublishDate?: Nullish<string>;
}

export interface FoundEditionInformation {
  description?: Nullish<string>;
  pageCount?: Nullish<number>;
  physicalFormat?: Nullish<string>;
  series?: Nullish<readonly string[]>;
}

export interface TitleSearch {
  text: string;
  language: string;
}

export abstract class MetadataProvider {
  abstract findByIsbn(isbn: Isbn): Promise<Nullish<BookMatch>>;
  abstract searchByTitle(search: TitleSearch): Promise<BookMatch[]>;
  abstract findBook(source: BookSource): Promise<Nullish<FoundBook>>;
  abstract findEditions(book: FoundBook): Promise<FoundEdition[]>;
  abstract findBookInformation(source: BookSource): Promise<Nullish<FoundBookInformation>>;
  abstract findEditionInformation(isbn: Isbn): Promise<Nullish<FoundEditionInformation>>;
}
