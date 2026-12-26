import type { FoundEdition } from '@owned/catalog-application';
import type { EditionDetails } from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';
import { InvalidIsbnException, Isbn } from '@owned/shared-kernel';

import type { OpenLibraryListedEdition } from './open-library-editions.response';
import { toEditionDetails } from './to-book-match';

const LANGUAGE_PATH = '/languages/';
const ENGLISH = 'en';

export function toFoundEditions(
  entries: readonly OpenLibraryListedEdition[],
  bookTitle: string,
): FoundEdition[] {
  const editions = new Map<string, FoundEdition>();

  for (const entry of entries) {
    for (const isbn of isbnsOf(entry)) {
      const code = isbn.toPrimitives();

      if (!editions.has(code)) {
        editions.set(code, { isbn, details: toDetails(entry, bookTitle) });
      }
    }
  }

  return borrowCovers(
    [...editions.values()],
    entries.map(entry => toDetails(entry, bookTitle)),
  );
}

function borrowCovers(editions: FoundEdition[], all: EditionDetails[]): FoundEdition[] {
  const withCover = all
    .filter(details => details.coverUrl)
    .sort((one, other) => (other.publishedYear ?? 0) - (one.publishedYear ?? 0));
  const newestIn = (language: Nullish<string>) =>
    language ? withCover.find(details => details.language === language) : undefined;

  return editions.map(edition => {
    if (edition.details.coverUrl) {
      return edition;
    }

    const lender = newestIn(edition.details.language) ?? newestIn(ENGLISH);

    return lender
      ? {
          ...edition,
          details: { ...edition.details, coverUrl: lender.coverUrl, isCoverBorrowed: true },
        }
      : edition;
  });
}

function toDetails(entry: OpenLibraryListedEdition, bookTitle: string) {
  return toEditionDetails(
    {
      title: entry.title,
      subtitle: entry.subtitle,
      publisher: entry.publishers,
      publish_date: entry.publish_date ? [entry.publish_date] : undefined,
      language: entry.languages?.map(({ key }) => key.replace(LANGUAGE_PATH, '')),
      cover_i: entry.covers?.find(cover => cover !== null && cover > 0) ?? undefined,
    },
    bookTitle,
  );
}

function isbnsOf({ isbn_13, isbn_10 }: OpenLibraryListedEdition): Isbn[] {
  const codes = isbn_13?.length ? isbn_13 : (isbn_10 ?? []);

  return codes.map(parseIsbn).filter(isbn => isbn !== undefined);
}

function parseIsbn(code: string): Nullish<Isbn> {
  try {
    return Isbn.fromString(code);
  } catch (error) {
    if (error instanceof InvalidIsbnException) {
      return undefined;
    }

    throw error;
  }
}
