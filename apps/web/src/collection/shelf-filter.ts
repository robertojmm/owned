import type { ShelfBook } from './types';

export const SHELF_FILTERS = ['all', 'withoutEdition', 'completing', 'manual'] as const;

export type ShelfFilter = (typeof SHELF_FILTERS)[number];

const MATCHES: Record<ShelfFilter, (book: ShelfBook) => boolean> = {
  all: () => true,
  withoutEdition: book =>
    Boolean(book.bookId) && !book.isManual && book.entries.every(({ isbn }) => !isbn),
  completing: book => !book.bookId,
  manual: book => book.isManual,
};

export function toShelfFilter(text: string | null): ShelfFilter {
  return SHELF_FILTERS.find(filter => filter === text) ?? 'all';
}

export function filterShelf(books: readonly ShelfBook[], filter: ShelfFilter): ShelfBook[] {
  return books.filter(MATCHES[filter]);
}
