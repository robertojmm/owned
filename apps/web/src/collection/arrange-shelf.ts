import type { ShelfBook } from './types';

export const SHELF_ORDERS = ['recent', 'title', 'author'] as const;

export type ShelfOrder = (typeof SHELF_ORDERS)[number];

export function toShelfOrder(text: string | null): ShelfOrder {
  return SHELF_ORDERS.find(order => order === text) ?? 'recent';
}

export function arrangeShelf(
  newestFirst: readonly ShelfBook[],
  { filter, order, language }: { filter: string; order: ShelfOrder; language: string },
): ShelfBook[] {
  const words = simplify(filter).split(/\s+/).filter(Boolean);
  const books = newestFirst.filter(book => {
    const text = simplify(describe(book));

    return words.every(word => text.includes(word));
  });

  if (order === 'recent') {
    return books;
  }

  const { compare } = new Intl.Collator(language, { numeric: true, sensitivity: 'base' });
  const compareTexts = (a: string | undefined, b: string | undefined) =>
    Number(!a) - Number(!b) || compare(a ?? '', b ?? '');
  const compareTitles = (a: ShelfBook, b: ShelfBook) => compareTexts(a.title, b.title);

  return books.sort((a, b) =>
    order === 'title'
      ? compareTitles(a, b)
      : compareTexts(a.authors[0], b.authors[0]) || compareTitles(a, b),
  );
}

function describe({ title, originalTitle, authors, entries }: ShelfBook): string {
  return [title, originalTitle, ...authors, ...entries.map(({ isbn }) => isbn)]
    .filter(Boolean)
    .join(' ');
}

function simplify(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/gu, '');
}
