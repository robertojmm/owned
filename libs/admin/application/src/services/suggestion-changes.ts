import { CatalogEditionNotFoundException } from '../exceptions/catalog-edition-not-found.exception';
import type {
  BookCorrection,
  CatalogBookDetail,
  CatalogEditionRow,
  EditionCorrection,
} from '../ports/catalog-curation';
import type { BookChanges, EditionChanges, SuggestedChanges } from '../ports/catalog-suggestions';

export interface CurrentValues {
  book: BookCorrection;
  edition?: EditionCorrection;
}

export function currentValuesOf(detail: CatalogBookDetail, isbn?: string): CurrentValues {
  const book = { title: detail.title, authors: detail.authors };

  if (!isbn) {
    return { book };
  }

  const edition = detail.editions.find(edition => edition.isbn === isbn);

  if (!edition) {
    throw new CatalogEditionNotFoundException(isbn);
  }

  return { book, edition: editionValuesOf(edition) };
}

export function editionValuesOf(edition: CatalogEditionRow): EditionCorrection {
  return {
    title: edition.title,
    subtitle: edition.subtitle,
    publisher: edition.publisher,
    publishedYear: edition.publishedYear,
    language: edition.language,
  };
}

export function differsFrom<Values extends object>(current: Values, proposed: Values): boolean {
  return Object.keys(changesBetween(current, proposed)).length > 0;
}

export function changesBetween<Values extends object>(
  current: Values,
  proposed: Values,
): Partial<Values> {
  const changes: Partial<Values> = {};

  for (const key of Object.keys(proposed) as (keyof Values)[]) {
    if (!isSame(current[key], proposed[key])) {
      changes[key] = proposed[key];
    }
  }

  return changes;
}

export function isStale(
  current: CurrentValues,
  { book, edition }: SuggestedChanges,
  before: SuggestedChanges,
): boolean {
  return (
    differs(current.book, book, before.book) ||
    (current.edition !== undefined && differs(current.edition, edition, before.edition))
  );
}

export function hasChanges({ book, edition }: SuggestedChanges): boolean {
  return Object.keys(book ?? {}).length > 0 || Object.keys(edition ?? {}).length > 0;
}

export function applyChanges<Values extends object>(
  current: Values,
  changes?: Partial<Values>,
): Values {
  return { ...current, ...changes };
}

function differs<Values extends object>(
  current: Values,
  changes: BookChanges | EditionChanges | undefined,
  before: Partial<Values> | undefined,
): boolean {
  return Object.keys(changes ?? {}).some(key => {
    const field = key as keyof Values;

    return !isSame(current[field], before?.[field]);
  });
}

function isSame(one: unknown, other: unknown): boolean {
  return JSON.stringify(one ?? null) === JSON.stringify(other ?? null);
}
