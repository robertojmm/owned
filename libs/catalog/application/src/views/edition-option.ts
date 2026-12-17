import type { Edition } from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';

const ISBN_PREFIXES: Record<string, readonly string[]> = {
  en: ['9780', '9781'],
  es: ['97884', '97913'],
};

export interface EditionOption {
  isbn: string;
  title: string;
  subtitle: Nullish<string>;
  publisher: Nullish<string>;
  publishedYear: Nullish<number>;
  language: Nullish<string>;
  coverUrl: Nullish<string>;
  isInLanguage: boolean;
}

export function toEditionOptions(editions: readonly Edition[], language: string): EditionOption[] {
  return editions
    .map(edition => ({
      isbn: edition.isbn.toPrimitives(),
      title: edition.title,
      subtitle: edition.subtitle,
      publisher: edition.publisher,
      publishedYear: edition.publishedYear,
      language: edition.language,
      coverUrl: edition.coverUrl,
      isInLanguage: isInLanguage(edition, language),
    }))
    .sort(
      (a, b) =>
        Number(b.isInLanguage) - Number(a.isInLanguage) ||
        (b.publishedYear ?? 0) - (a.publishedYear ?? 0) ||
        a.isbn.localeCompare(b.isbn),
    );
}

function isInLanguage(edition: Edition, language: string): boolean {
  if (edition.language) {
    return edition.language.split('-')[0] === language;
  }

  const isbn = edition.isbn.toPrimitives();

  return (ISBN_PREFIXES[language] ?? []).some(prefix => isbn.startsWith(prefix));
}
