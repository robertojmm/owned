import { type BookInformation, createBookInformation } from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';

import type { BookSource, MetadataProvider } from '../ports/metadata-provider';
import type { FoundSummary, SummaryProvider } from '../ports/summary-provider';

export interface BookToFetch {
  source: BookSource;
  title: string;
  authors: readonly string[];
}

export class BookInformationFetcher {
  constructor(
    private readonly provider: MetadataProvider,
    private readonly summaries: SummaryProvider,
  ) {}

  async fetch(book: BookToFetch, kept: Nullish<BookInformation>): Promise<BookInformation> {
    const [found, summaries] = await Promise.all([
      this.provider.findBookInformation(book.source),
      this.summaries.findSummaries(book).catch(() => keptSummaries(kept)),
    ]);

    return createBookInformation(found ?? {}, summaries);
  }
}

function keptSummaries(kept: Nullish<BookInformation>): FoundSummary[] {
  return (kept?.descriptions ?? []).flatMap(({ source, language, text, url }) =>
    source === 'wikipedia' && language && url ? [{ language, text, url }] : [],
  );
}
