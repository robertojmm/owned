import type { BookInformation, EditionInformation } from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';
import type { BookId, Isbn } from '@owned/shared-kernel';

export interface Fetched<Information> {
  information: Information;
  fetchedAt: Date;
}

export abstract class CatalogInformationRepository {
  abstract findBook(bookId: BookId): Promise<Nullish<Fetched<BookInformation>>>;
  abstract saveBook(bookId: BookId, information: BookInformation, fetchedAt: Date): Promise<void>;
  abstract findEdition(isbn: Isbn): Promise<Nullish<Fetched<EditionInformation>>>;
  abstract saveEdition(isbn: Isbn, information: EditionInformation, fetchedAt: Date): Promise<void>;
  abstract expireEditions(isbns: readonly Isbn[]): Promise<number>;
}
