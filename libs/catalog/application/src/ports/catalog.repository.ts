import type { Book, Edition } from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';
import type { BookId, Isbn, UserId } from '@owned/shared-kernel';

import type { BookMatch, BookSource, FoundBook } from './metadata-provider';

export interface CatalogEntry {
  book: Book;
  edition: Edition;
}

export interface SourceState {
  source: BookSource;
  editionsFetchedAt: Nullish<Date>;
}

export interface KnownBook {
  id: BookId;
  source: BookSource;
}

export interface ManualBook {
  book: Book;
  edition?: Nullish<Edition>;
}

export interface KeptManualBook {
  book: Book;
  ownerId: Nullish<UserId>;
}

export abstract class CatalogRepository {
  abstract findByIsbn(isbn: Isbn, userId: UserId): Promise<Nullish<CatalogEntry>>;
  abstract findOrAdd(isbn: Isbn, match: BookMatch): Promise<CatalogEntry>;

  abstract findBook(id: BookId, userId?: UserId): Promise<Nullish<Book>>;
  abstract findBookBySource(source: BookSource): Promise<Nullish<Book>>;
  abstract findKnownBooks(sources: readonly BookSource[]): Promise<KnownBook[]>;
  abstract findOrAddBook(book: FoundBook): Promise<Book>;

  abstract findEditions(bookId: BookId, userId: UserId): Promise<Edition[]>;
  abstract findSources(bookId: BookId): Promise<SourceState[]>;
  abstract addEditions(source: BookSource, editions: Edition[], fetchedAt: Date): Promise<void>;

  abstract addManualBook(book: ManualBook, ownerId: Nullish<UserId>): Promise<void>;
  abstract findManualBook(id: BookId): Promise<Nullish<KeptManualBook>>;
  abstract replaceManualBook(book: ManualBook, ownerId: Nullish<UserId>): Promise<void>;
  abstract removeManualBook(id: BookId): Promise<void>;
  abstract searchManualBooks(text: string, userId: UserId): Promise<ManualBook[]>;
}
