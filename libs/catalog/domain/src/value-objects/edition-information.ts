import type { Nullish } from '@owned/custom-types';

import { cleanText } from '../services/clean-text';
import { type BookDescription, createOpenLibraryDescription } from './book-description';
import { type BookFormat, toBookFormat } from './book-format';

const MAX_PAGES = 20_000;

export interface EditionInformation {
  pageCount: Nullish<number>;
  format: Nullish<BookFormat>;
  series: Nullish<string>;
  descriptions: readonly BookDescription[];
}

export function createEditionInformation(found: {
  description?: Nullish<string>;
  pageCount?: Nullish<number>;
  physicalFormat?: Nullish<string>;
  series?: Nullish<readonly string[]>;
}): EditionInformation {
  const { pageCount } = found;
  const description = createOpenLibraryDescription(found.description);

  return {
    pageCount:
      pageCount !== undefined &&
      Number.isInteger(pageCount) &&
      pageCount > 0 &&
      pageCount <= MAX_PAGES
        ? pageCount
        : undefined,
    format: toBookFormat(found.physicalFormat),
    series: cleanText(found.series?.[0]?.replace(/\s*;\s*/g, ', ')),
    descriptions: description ? [description] : [],
  };
}
