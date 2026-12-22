import type { Nullish } from '@owned/custom-types';

import { cleanDescription } from '../services/clean-description';

const YEAR = /\b(\d{4})\b/;
const FIRST_YEAR = 1000;
const LAST_YEAR = 2999;

export interface BookInformation {
  description: Nullish<string>;
  firstPublishedYear: Nullish<number>;
}

export function createBookInformation(found: {
  description?: Nullish<string>;
  firstPublishDate?: Nullish<string>;
}): BookInformation {
  const year = Number(found.firstPublishDate?.match(YEAR)?.[1]);

  return {
    description: cleanDescription(found.description),
    firstPublishedYear: year >= FIRST_YEAR && year <= LAST_YEAR ? year : undefined,
  };
}
