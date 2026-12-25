import type { Nullish } from '@owned/custom-types';

import { cleanDescription } from '../services/clean-description';
import { cleanText } from '../services/clean-text';
import { detectLanguage } from '../services/detect-language';

export const DESCRIPTION_SOURCES = ['open-library', 'wikipedia'] as const;
export const WIKIPEDIA_LANGUAGES = ['es', 'en'] as const;
export const WIKIPEDIA_LICENSE = {
  name: 'CC BY-SA 4.0',
  url: 'https://creativecommons.org/licenses/by-sa/4.0/',
} as const;

const MAX_WIKIPEDIA_LENGTH = 2_000;

export type DescriptionSource = (typeof DESCRIPTION_SOURCES)[number];

export interface BookDescription {
  source: DescriptionSource;
  language: Nullish<string>;
  text: string;
  url: Nullish<string>;
}

export function isDescriptionSource(source: string): source is DescriptionSource {
  return (DESCRIPTION_SOURCES as readonly string[]).includes(source);
}

export function createOpenLibraryDescription(found: Nullish<string>): Nullish<BookDescription> {
  const text = cleanDescription(found);

  return text
    ? { source: 'open-library', language: detectLanguage(text), text, url: undefined }
    : undefined;
}

export function createWikipediaDescriptions(
  found: readonly { language: string; text?: Nullish<string>; url?: Nullish<string> }[],
): BookDescription[] {
  const kept = found
    .map(createWikipediaDescription)
    .filter((description): description is BookDescription => description !== undefined);

  return kept.filter(
    (description, index) =>
      kept.findIndex(other => other.language === description.language) === index,
  );
}

function createWikipediaDescription(found: {
  language: string;
  text?: Nullish<string>;
  url?: Nullish<string>;
}): Nullish<BookDescription> {
  const text = cleanText(found.text);

  if (
    !text ||
    text.length > MAX_WIKIPEDIA_LENGTH ||
    !(WIKIPEDIA_LANGUAGES as readonly string[]).includes(found.language) ||
    !isWikipediaPage(found.url, found.language)
  ) {
    return undefined;
  }

  return { source: 'wikipedia', language: found.language, text, url: found.url };
}

function isWikipediaPage(url: Nullish<string>, language: string): url is string {
  return new RegExp(`^https://${language}\\.wikipedia\\.org/\\S*$`).test(url ?? '');
}
