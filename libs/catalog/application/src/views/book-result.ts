import type { EditionDetails } from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';

import type { KnownBook, ManualBook } from '../ports/catalog.repository';
import type { BookMatch, FoundBook } from '../ports/metadata-provider';

export interface ManualBookResult {
  book: { id: string; title: string; authors: readonly string[] };
  edition: EditionDetails;
  isbn?: Nullish<string>;
}

export interface ProviderBookResult extends BookMatch {
  book: FoundBook & { id?: string };
}

export type BookResult = ProviderBookResult | ManualBookResult;

export function toProviderBookResult(
  match: BookMatch,
  knownBooks: readonly KnownBook[],
): ProviderBookResult {
  const { provider, bookId } = match.book.source;
  const known = knownBooks.find(
    ({ source }) => source.provider === provider && source.bookId === bookId,
  );

  return known ? { ...match, book: { ...match.book, id: known.id.toPrimitives() } } : match;
}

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
