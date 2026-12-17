import type { Nullish } from '@owned/custom-types';

import type { CatalogEntry } from '../ports/catalog.repository';

export interface EditionView {
  isbn: string;
  title: string;
  subtitle: Nullish<string>;
  publisher: Nullish<string>;
  publishedYear: Nullish<number>;
  language: Nullish<string>;
  coverUrl: Nullish<string>;
  book: {
    id: string;
    title: string;
    authors: readonly string[];
  };
}

export function toEditionView({ book, edition }: CatalogEntry): EditionView {
  return {
    isbn: edition.isbn.toPrimitives(),
    title: edition.title,
    subtitle: edition.subtitle,
    publisher: edition.publisher,
    publishedYear: edition.publishedYear,
    language: edition.language,
    coverUrl: edition.coverUrl,
    book: { id: book.id.toPrimitives(), title: book.title, authors: book.authors },
  };
}
