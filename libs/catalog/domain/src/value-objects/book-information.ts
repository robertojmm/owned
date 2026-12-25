import type { Nullish } from '@owned/custom-types';

import {
  type BookDescription,
  createOpenLibraryDescription,
  createWikipediaDescriptions,
} from './book-description';

const YEAR = /\b(\d{4})\b/;
const FIRST_YEAR = 1000;
const LAST_YEAR = 2999;

export interface BookInformation {
  firstPublishedYear: Nullish<number>;
  descriptions: readonly BookDescription[];
}

export function createBookInformation(
  found: {
    description?: Nullish<string>;
    firstPublishDate?: Nullish<string>;
  },
  summaries: readonly { language: string; text?: Nullish<string>; url?: Nullish<string> }[] = [],
): BookInformation {
  const year = Number(found.firstPublishDate?.match(YEAR)?.[1]);
  const description = createOpenLibraryDescription(found.description);

  return {
    firstPublishedYear: year >= FIRST_YEAR && year <= LAST_YEAR ? year : undefined,
    descriptions: [
      ...(description ? [description] : []),
      ...createWikipediaDescriptions(summaries),
    ],
  };
}
