const MONTHS = 12;
const SHOWN_FAVORITES = 3;
const MIN_FAVORITE_RATING = 4;
const MIN_BOOKS_BY_TOP_AUTHOR = 2;
const MIN_TIMED_READINGS = 2;
const ONE_DAY_IN_MS = 24 * 60 * 60 * 1000;

export interface YearReading<Book> {
  book: Book;
  bookId: string;
  authors: readonly string[];
  startedOn?: string;
  finishedOn: string;
  rating?: number;
  pageCount?: number;
  isReread: boolean;
  isShown: boolean;
}

export interface TimedBook<Book> {
  book: Book;
  days: number;
}

export interface FinishedBook<Book> {
  book: Book;
  finishedOn: string;
  rating?: number;
}

export interface YearInReview<Book> {
  readCount: number;
  months: number[];
  pages?: { total: number; bookCount: number };
  averageRating?: number;
  favorites: Book[];
  topAuthor?: { name: string; count: number };
  fastest?: TimedBook<Book>;
  longest?: TimedBook<Book>;
  rereadCount: number;
  books: FinishedBook<Book>[];
}

export function reviewYear<Book>(readings: readonly YearReading<Book>[]): YearInReview<Book> {
  const sorted = [...readings].sort(
    (a, b) => a.finishedOn.localeCompare(b.finishedOn) || a.bookId.localeCompare(b.bookId),
  );
  const shown = sorted.filter(({ isShown }) => isShown);
  const months = Array.from({ length: MONTHS }, () => 0);

  for (const { finishedOn } of sorted) {
    months[Number(finishedOn.slice(5, 7)) - 1] += 1;
  }

  const paged = sorted.filter(({ pageCount }) => pageCount !== undefined && pageCount > 0);
  const rated = [
    ...new Map(
      sorted.flatMap(({ bookId, rating }) =>
        rating === undefined ? [] : [[bookId, rating] as const],
      ),
    ).values(),
  ];
  const timed = shown
    .filter(({ startedOn }) => startedOn !== undefined)
    .map(reading => ({ book: reading.book, days: daysBetween(reading) }));
  const byDays = [...timed].sort((a, b) => a.days - b.days);

  return {
    readCount: new Set(sorted.map(({ bookId }) => bookId)).size,
    months,
    pages: paged.length
      ? {
          total: paged.reduce((total, { pageCount = 0 }) => total + pageCount, 0),
          bookCount: paged.length,
        }
      : undefined,
    averageRating: rated.length
      ? rated.reduce((total, rating) => total + rating, 0) / rated.length
      : undefined,
    favorites: favoritesOf(shown),
    topAuthor: topAuthorOf(shown),
    fastest: timed.length >= MIN_TIMED_READINGS ? byDays[0] : undefined,
    longest: timed.length >= MIN_TIMED_READINGS ? byDays[byDays.length - 1] : undefined,
    rereadCount: new Set(sorted.filter(({ isReread }) => isReread).map(({ bookId }) => bookId))
      .size,
    books: shown.map(({ book, finishedOn, rating }) => ({ book, finishedOn, rating })),
  };
}

function daysBetween({ startedOn = '', finishedOn }: YearReading<unknown>): number {
  return Math.round((Date.parse(finishedOn) - Date.parse(startedOn)) / ONE_DAY_IN_MS) + 1;
}

function favoritesOf<Book>(readings: readonly YearReading<Book>[]): Book[] {
  const seen = new Set<string>();

  return readings
    .filter(({ rating = 0 }) => rating >= MIN_FAVORITE_RATING)
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.finishedOn.localeCompare(a.finishedOn))
    .filter(({ bookId }) => !seen.has(bookId) && Boolean(seen.add(bookId)))
    .slice(0, SHOWN_FAVORITES)
    .map(({ book }) => book);
}

function topAuthorOf(
  readings: readonly YearReading<unknown>[],
): YearInReview<unknown>['topAuthor'] {
  const books = new Map<string, Set<string>>();

  for (const { bookId, authors } of readings) {
    for (const name of new Set(authors)) {
      books.set(name, (books.get(name) ?? new Set()).add(bookId));
    }
  }

  const [top] = [...books]
    .map(([name, ids]) => ({ name, count: ids.size }))
    .filter(({ count }) => count >= MIN_BOOKS_BY_TOP_AUTHOR)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  return top;
}
