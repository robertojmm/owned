import { MAX_RATING, MIN_RATING } from '../value-objects/rating.value-object';

export const MIN_BOOKS_IN_COMMON = 3;
const SHOWN_BOOKS = 3;
const FAR_APART = 2;

export interface SharedRating<Book> {
  book: Book;
  theirs: number;
  mine: number;
}

export interface Affinity<Book> {
  percent: number;
  commonCount: number;
  agreed: SharedRating<Book>[];
  disagreed: SharedRating<Book>[];
}

export function affinityBetween<Book>(
  shared: readonly SharedRating<Book>[],
): Affinity<Book> | undefined {
  if (shared.length < MIN_BOOKS_IN_COMMON) {
    return undefined;
  }

  const gapOf = ({ theirs, mine }: SharedRating<Book>) => Math.abs(theirs - mine);
  const widestGap = MAX_RATING - MIN_RATING;
  const meanGap = shared.reduce((total, rating) => total + gapOf(rating), 0) / shared.length;

  return {
    percent: Math.round(100 * (1 - meanGap / widestGap)),
    commonCount: shared.length,
    agreed: shared.filter(rating => gapOf(rating) === 0).slice(0, SHOWN_BOOKS),
    disagreed: shared
      .filter(rating => gapOf(rating) >= FAR_APART)
      .sort((a, b) => gapOf(b) - gapOf(a))
      .slice(0, SHOWN_BOOKS),
  };
}
