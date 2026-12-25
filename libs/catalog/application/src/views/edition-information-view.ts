import {
  type BookDescription,
  type BookFormat,
  type BookInformation,
  detectLanguage,
  type EditionInformation,
  WIKIPEDIA_LICENSE,
} from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';

export interface DescriptionSource {
  name: 'wikipedia';
  url: string;
  license: string;
  licenseUrl: string;
}

export interface EditionInformationView {
  description: Nullish<string>;
  descriptionLanguage: Nullish<string>;
  descriptionSource: Nullish<DescriptionSource>;
  firstPublishedYear: Nullish<number>;
  pageCount: Nullish<number>;
  format: Nullish<BookFormat>;
  series: Nullish<string>;
}

interface Description {
  text: string;
  language: Nullish<string>;
  source?: DescriptionSource;
}

export function toEditionInformationView(
  book: Nullish<BookInformation>,
  edition: Nullish<EditionInformation>,
  language: string,
): EditionInformationView {
  const descriptions = [...(edition?.descriptions ?? []), ...(book?.descriptions ?? [])].map(
    toDescription,
  );
  const synopses = descriptions.filter(found => found.source === undefined);
  const summaries = descriptions.filter(found => found.source !== undefined);
  const isInLanguage = (found: Description) => found.language === language;
  const description =
    synopses.find(isInLanguage) ??
    summaries.find(isInLanguage) ??
    synopses.at(0) ??
    summaries.find(found => found.language === 'en') ??
    summaries.at(0);

  return {
    description: description?.text,
    descriptionLanguage: description?.language,
    descriptionSource: description?.source,
    firstPublishedYear: book?.firstPublishedYear,
    pageCount: edition?.pageCount,
    format: edition?.format,
    series: edition?.series,
  };
}

function toDescription({ source, language, text, url }: BookDescription): Description {
  return {
    text,
    language: language ?? detectLanguage(text),
    source:
      source === 'wikipedia' && url
        ? {
            name: 'wikipedia',
            url,
            license: WIKIPEDIA_LICENSE.name,
            licenseUrl: WIKIPEDIA_LICENSE.url,
          }
        : undefined,
  };
}
