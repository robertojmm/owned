import type { Nullish } from '@owned/custom-types';

import type { CatalogEntry } from '../ports/catalog.repository';
import { type BookView, type ManualFlags, toBookView } from './book-view';

export interface EditionView {
  isbn: string;
  title: string;
  subtitle: Nullish<string>;
  publisher: Nullish<string>;
  publishedYear: Nullish<number>;
  language: Nullish<string>;
  coverUrl: Nullish<string>;
  isCoverBorrowed: boolean;
  book: BookView;
}

export function toEditionView({ book, edition }: CatalogEntry, manual?: ManualFlags): EditionView {
  return {
    isbn: edition.isbn.toPrimitives(),
    title: edition.title,
    subtitle: edition.subtitle,
    publisher: edition.publisher,
    publishedYear: edition.publishedYear,
    language: edition.language,
    coverUrl: edition.coverUrl,
    isCoverBorrowed: edition.isCoverBorrowed,
    book: toBookView(book, manual),
  };
}
