import type { Book, Edition } from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';
import type { BookId, Isbn } from '@owned/shared-kernel';

import type { BookMatch, BookSource, FoundBook } from './metadata-provider';

export interface CatalogEntry {
  book: Book;
  edition: Edition;
}

export interface SourceState {
  source: BookSource;
  editionsFetchedAt: Nullish<Date>;
}

export abstract class CatalogRepository {
  abstract findByIsbn(isbn: Isbn): Promise<Nullish<CatalogEntry>>;
  abstract findOrAdd(isbn: Isbn, match: BookMatch): Promise<CatalogEntry>;

  abstract findBook(id: BookId): Promise<Nullish<Book>>;
  abstract findBookBySource(source: BookSource): Promise<Nullish<Book>>;
  abstract findOrAddBook(book: FoundBook): Promise<Book>;

  abstract findEditions(bookId: BookId): Promise<Edition[]>;
  abstract findSources(bookId: BookId): Promise<SourceState[]>;
  abstract addEditions(source: BookSource, editions: Edition[], fetchedAt: Date): Promise<void>;
}
