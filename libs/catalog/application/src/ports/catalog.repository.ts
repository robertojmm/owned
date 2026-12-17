import type { Book, Edition } from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';
import type { Isbn } from '@owned/shared-kernel';

import type { BookMatch } from './metadata-provider';

export interface CatalogEntry {
  book: Book;
  edition: Edition;
}

export abstract class CatalogRepository {
  abstract findByIsbn(isbn: Isbn): Promise<Nullish<CatalogEntry>>;
  abstract findOrAdd(isbn: Isbn, match: BookMatch): Promise<CatalogEntry>;
}
