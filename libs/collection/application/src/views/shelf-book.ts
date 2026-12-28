import type { Nullish } from '@owned/custom-types';

import type { ShelfEntry } from '../ports/shelf-reader';

export interface ShelfBook {
  bookId: Nullish<string>;
  title: Nullish<string>;
  originalTitle: Nullish<string>;
  authors: readonly string[];
  isManual: boolean;
  coverUrl: Nullish<string>;
  addedAt: string;
  entries: {
    id: string;
    isbn: Nullish<string>;
    publisher: Nullish<string>;
    publishedYear: Nullish<number>;
    formats: Nullish<string[]>;
  }[];
}

export function toShelfBooks(newestFirst: readonly ShelfEntry[]): ShelfBook[] {
  const entriesByBook = new Map<string, ShelfEntry[]>();

  for (const entry of newestFirst) {
    const key = entry.book?.id ?? entry.id;

    entriesByBook.set(key, [...(entriesByBook.get(key) ?? []), entry]);
  }

  return [...entriesByBook.values()].map(toShelfBook);
}

function toShelfBook(entries: ShelfEntry[]): ShelfBook {
  const [{ book, addedAt }] = entries;
  const shown = entries.map(({ edition, label }) => edition ?? label).filter(isPresent);
  const title = shown[0]?.title ?? book?.title;

  return {
    bookId: book?.id,
    title,
    originalTitle: book?.title === title ? undefined : book?.title,
    authors: book?.authors ?? [],
    isManual: book?.isManual ?? false,
    coverUrl: shown.find(({ coverUrl }) => coverUrl)?.coverUrl,
    addedAt: addedAt.toISOString(),
    entries: entries.map(({ id, isbn, edition, formats }) => ({
      id,
      isbn,
      publisher: edition?.publisher,
      publishedYear: edition?.publishedYear,
      formats: formats ? [...formats] : undefined,
    })),
  };
}

function isPresent<Value>(value: Nullish<Value>): value is Value {
  return value !== undefined;
}
