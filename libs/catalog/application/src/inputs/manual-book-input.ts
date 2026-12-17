import { Book, Edition } from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';
import { type BookId, Isbn } from '@owned/shared-kernel';

import type { ManualBook } from '../ports/catalog.repository';

export interface ManualBookInput {
  title: string;
  authors: readonly string[];
  edition?: Nullish<{
    isbn: string;
    publisher?: Nullish<string>;
    publishedYear?: Nullish<number>;
  }>;
}

export function createManualBook(
  id: BookId,
  { title, authors, edition }: ManualBookInput,
): ManualBook {
  const book = new Book(id, { title, authors });

  return {
    book,
    edition:
      edition &&
      new Edition(Isbn.fromString(edition.isbn), id, {
        title: book.title,
        publisher: edition.publisher,
        publishedYear: edition.publishedYear,
      }),
  };
}
