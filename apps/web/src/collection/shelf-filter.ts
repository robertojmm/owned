import type { BookReadings } from '../reading/types';
import type { Format, ShelfBook } from './types';

export const READING_FILTERS = ['toRead', 'reading', 'read'] as const;
export const SHELF_FILTERS = [
  'all',
  ...READING_FILTERS,
  'withoutEdition',
  'completing',
  'manual',
  'paper',
  'ebook',
] as const;

export const FORMAT_FILTERS = ['paper', 'ebook'] as const;

export type ShelfFilter = (typeof SHELF_FILTERS)[number];

const MATCHES: Record<ShelfFilter, (book: ShelfBook, readings?: BookReadings) => boolean> = {
  all: () => true,
  toRead: (_book, readings) => !readings,
  reading: (_book, readings) => readings?.status === 'reading',
  read: (_book, readings) => Boolean(readings?.readings.some(({ isFinished }) => isFinished)),
  withoutEdition: book =>
    Boolean(book.bookId) && !book.isManual && book.entries.every(({ isbn }) => !isbn),
  completing: book => !book.bookId,
  manual: book => book.isManual,
  paper: book => formatsOf(book).includes('paper'),
  ebook: book => formatsOf(book).includes('ebook'),
};

export function formatsOf({ entries }: ShelfBook): Format[] {
  const kept = entries.flatMap(({ formats }) => formats ?? ['paper']);

  return (['paper', 'ebook'] as const).filter(format => kept.includes(format));
}

export function hasEbooks(books: readonly ShelfBook[]): boolean {
  return books.some(book => formatsOf(book).includes('ebook'));
}

export function toShelfFilter(text: string | null): ShelfFilter {
  return SHELF_FILTERS.find(filter => filter === text) ?? 'all';
}

export function isReadingFilter(filter: ShelfFilter): boolean {
  return READING_FILTERS.some(other => other === filter);
}

export function filterShelf(
  books: readonly ShelfBook[],
  filter: ShelfFilter,
  readings: ReadonlyMap<string, BookReadings> = new Map(),
): ShelfBook[] {
  return books.filter(book =>
    MATCHES[filter](book, book.bookId ? readings.get(book.bookId) : undefined),
  );
}
