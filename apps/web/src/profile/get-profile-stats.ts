import { MAX_RATING } from '@owned/reading-domain';

import { formatsOf } from '../collection/shelf-filter';
import type { ShelfBook } from '../collection/types';
import type { BookReadings } from '../reading/types';

const SHOWN_YEARS = 5;
const SHOWN_AUTHORS = 3;

export interface ProfileStats {
  readCount: number;
  readingCount: number;
  toReadCount: number;
  finishedThisYear: number;
  years: { year: string; count: number }[];
  undatedCount: number;
  averageRating?: number;
  ratings: number[];
  authors: { name: string; count: number }[];
  formats: { paperOnly: number; both: number; ebookOnly: number };
}

export function getProfileStats(
  owned: readonly ShelfBook[],
  readings: readonly BookReadings[],
  today: string,
): ProfileStats {
  const ownedIds = new Set(owned.map(({ bookId }) => bookId));
  const books = readings.filter(({ bookId }) => ownedIds.has(bookId));
  const finished = books.flatMap(book => book.readings.filter(({ isFinished }) => isFinished));
  const years = countBy(finished.flatMap(({ finishedOn }) => finishedOn?.slice(0, 4) ?? []));
  const given = books.flatMap(({ rating }) => rating ?? []);
  const kept = owned.map(book => formatsOf(book).join());

  return {
    readCount: books.filter(book => book.readings.some(({ isFinished }) => isFinished)).length,
    readingCount: books.filter(({ status }) => status === 'reading').length,
    toReadCount: owned.length - books.length,
    finishedThisYear: years.get(today.slice(0, 4)) ?? 0,
    years: [...years]
      .map(([year, count]) => ({ year, count }))
      .sort((a, b) => b.year.localeCompare(a.year))
      .slice(0, SHOWN_YEARS),
    undatedCount: finished.filter(({ finishedOn }) => !finishedOn).length,
    averageRating: given.length
      ? given.reduce((total, rating) => total + rating, 0) / given.length
      : undefined,
    ratings: Array.from(
      { length: MAX_RATING },
      (_, index) => given.filter(rating => rating === index + 1).length,
    ),
    authors: [...countBy(owned.flatMap(({ authors }) => [...new Set(authors)]))]
      .map(([name, count]) => ({ name, count }))
      .filter(({ count }) => count > 1)
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, SHOWN_AUTHORS),
    formats: {
      paperOnly: kept.filter(formats => formats === 'paper').length,
      both: kept.filter(formats => formats === 'paper,ebook').length,
      ebookOnly: kept.filter(formats => formats === 'ebook').length,
    },
  };
}

function countBy(values: readonly string[]): Map<string, number> {
  const counts = new Map<string, number>();

  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  return counts;
}
