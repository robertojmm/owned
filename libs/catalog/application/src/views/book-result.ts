import type { EditionDetails } from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';

import type { ManualBook } from '../ports/catalog.repository';
import type { BookMatch } from '../ports/metadata-provider';

export interface ManualBookResult {
  book: { id: string; title: string; authors: readonly string[] };
  edition: EditionDetails;
  isbn?: Nullish<string>;
}

export type BookResult = BookMatch | ManualBookResult;

export function toManualBookResult({ book, edition }: ManualBook): ManualBookResult {
  return {
    book: { id: book.id.toPrimitives(), title: book.title, authors: book.authors },
    edition: {
      title: edition?.title ?? book.title,
      publisher: edition?.publisher,
      publishedYear: edition?.publishedYear,
    },
    isbn: edition?.isbn.toPrimitives(),
  };
}
