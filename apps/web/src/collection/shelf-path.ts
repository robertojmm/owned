import type { ShelfBook } from './types';

export function shelfPath({ bookId, entries }: ShelfBook): string {
  const [{ isbn }] = entries;

  return bookId && (entries.length > 1 || !isbn) ? `/books/by-id/${bookId}` : `/books/${isbn}`;
}
