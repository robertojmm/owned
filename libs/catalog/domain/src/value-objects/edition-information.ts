import type { Nullish } from '@owned/custom-types';

import { cleanDescription } from '../services/clean-description';
import { cleanText } from '../services/clean-text';
import { type BookFormat, toBookFormat } from './book-format';

const MAX_PAGES = 20_000;

export interface EditionInformation {
  description: Nullish<string>;
  pageCount: Nullish<number>;
  format: Nullish<BookFormat>;
  series: Nullish<string>;
}

export function createEditionInformation(found: {
  description?: Nullish<string>;
  pageCount?: Nullish<number>;
  physicalFormat?: Nullish<string>;
  series?: Nullish<readonly string[]>;
}): EditionInformation {
  const { pageCount } = found;

  return {
    description: cleanDescription(found.description),
    pageCount:
      pageCount !== undefined &&
      Number.isInteger(pageCount) &&
      pageCount > 0 &&
      pageCount <= MAX_PAGES
        ? pageCount
        : undefined,
    format: toBookFormat(found.physicalFormat),
    series: cleanText(found.series?.[0]?.replace(/\s*;\s*/g, ', ')),
  };
}
