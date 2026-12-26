import type { BookMatch } from '@owned/catalog-application';
import { cleanText, type EditionDetails } from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';

import type { OpenLibraryEdition, OpenLibraryWork } from './open-library.response';

export const OPEN_LIBRARY = 'open-library';

const WORK_PATH = '/works/';
const YEAR = /\b(?:1[4-9]|20)\d{2}\b/;
const NOT_A_LANGUAGE = new Set(['und', 'mul', 'zxx']);

export function toBookMatch(
  work: OpenLibraryWork,
  edition: Nullish<OpenLibraryEdition>,
  { lendsWorkCover = false } = {},
): Nullish<BookMatch> {
  const title = cleanText(work.title) ?? cleanText(edition?.title);

  if (!title) {
    return undefined;
  }

  return {
    book: {
      source: { provider: OPEN_LIBRARY, bookId: work.key.replace(WORK_PATH, '') },
      title,
      authors: (work.author_name ?? []).map(cleanText).filter(name => name !== undefined),
    },
    edition: lendsWorkCover
      ? withWorkCover(toEditionDetails(edition, title), work.cover_i)
      : toEditionDetails(edition, title),
  };
}

function withWorkCover(details: EditionDetails, workCover: Nullish<number>): EditionDetails {
  const coverUrl = toCoverUrl(workCover);

  return details.coverUrl || !coverUrl ? details : { ...details, coverUrl, isCoverBorrowed: true };
}

export function toEditionDetails(
  edition: Nullish<OpenLibraryEdition>,
  bookTitle: string,
): EditionDetails {
  return {
    title: cleanText(edition?.title) ?? bookTitle,
    subtitle: cleanText(edition?.subtitle),
    publisher: cleanText(edition?.publisher?.[0]),
    publishedYear: toYear(edition?.publish_date),
    language: toLanguage(edition?.language),
    coverUrl: toCoverUrl(edition?.cover_i),
  };
}

function toYear(dates: readonly string[] = []): Nullish<number> {
  const year = dates.map(date => date.match(YEAR)?.[0]).find(match => match !== undefined);

  return year ? Number(year) : undefined;
}

function toLanguage(codes: readonly string[] = []): Nullish<string> {
  const code = codes.find(candidate => !NOT_A_LANGUAGE.has(candidate));

  try {
    return code && Intl.getCanonicalLocales(code)[0];
  } catch {
    return undefined;
  }
}

function toCoverUrl(coverId: Nullish<number>): Nullish<string> {
  return coverId && coverId > 0
    ? `https://covers.openlibrary.org/b/id/${coverId}-M.jpg`
    : undefined;
}
