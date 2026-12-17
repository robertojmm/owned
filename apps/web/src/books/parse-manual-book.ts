import { parseIsbn } from './parse-search';
import type { NewBook } from './types';

const MAX_AUTHORS = 20;
const MIN_YEAR = 1000;
const MAX_YEAR = 2100;

export type ManualBookField = 'title' | 'authors' | 'isbn' | 'publisher' | 'publishedYear';
export type ManualBookError =
  | 'noTitle'
  | 'noAuthors'
  | 'tooManyAuthors'
  | 'wrongIsbn'
  | 'wrongYear';

export type ParsedManualBook = { book: NewBook } | { error: ManualBookError };

export function parseManualBook(read: (field: ManualBookField) => string): ParsedManualBook {
  const title = read('title').trim();
  const authors = read('authors')
    .split(',')
    .map(author => author.trim())
    .filter(Boolean);
  const isbnText = read('isbn').trim();
  const isbn = parseIsbn(isbnText);
  const publisher = read('publisher').trim() || undefined;
  const yearText = read('publishedYear').trim();
  const publishedYear = yearText ? Number(yearText) : undefined;

  if (!title) {
    return { error: 'noTitle' };
  }
  if (authors.length === 0) {
    return { error: 'noAuthors' };
  }
  if (authors.length > MAX_AUTHORS) {
    return { error: 'tooManyAuthors' };
  }
  if (!isbnText) {
    return { book: { title, authors } };
  }
  if (!isbn) {
    return { error: 'wrongIsbn' };
  }
  if (publishedYear !== undefined && !isYear(publishedYear)) {
    return { error: 'wrongYear' };
  }

  return { book: { title, authors, edition: { isbn, publisher, publishedYear } } };
}

function isYear(year: number): boolean {
  return Number.isInteger(year) && year >= MIN_YEAR && year <= MAX_YEAR;
}
