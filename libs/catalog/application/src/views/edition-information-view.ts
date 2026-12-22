import {
  type BookFormat,
  type BookInformation,
  detectLanguage,
  type EditionInformation,
} from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';

export interface EditionInformationView {
  description: Nullish<string>;
  descriptionLanguage: Nullish<string>;
  firstPublishedYear: Nullish<number>;
  pageCount: Nullish<number>;
  format: Nullish<BookFormat>;
  series: Nullish<string>;
}

export function toEditionInformationView(
  book: Nullish<BookInformation>,
  edition: Nullish<EditionInformation>,
  language: string,
): EditionInformationView {
  const descriptions = [edition?.description, book?.description]
    .filter(description => description !== undefined)
    .map(text => ({ text, language: detectLanguage(text) }));
  const description = descriptions.find(found => found.language === language) ?? descriptions.at(0);

  return {
    description: description?.text,
    descriptionLanguage: description?.language,
    firstPublishedYear: book?.firstPublishedYear,
    pageCount: edition?.pageCount,
    format: edition?.format,
    series: edition?.series,
  };
}
