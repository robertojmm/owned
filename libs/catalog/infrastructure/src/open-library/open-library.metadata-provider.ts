import {
  type BookMatch,
  MetadataProvider,
  MetadataProviderUnavailableException,
  type TitleSearch,
} from '@owned/catalog-application';
import type { Nullish } from '@owned/custom-types';
import type { Isbn } from '@owned/shared-kernel';

import {
  type OpenLibraryEdition,
  type OpenLibraryResponse,
  OpenLibraryResponseSchema,
  type OpenLibraryWork,
} from './open-library.response';
import { OPEN_LIBRARY, toBookMatch } from './to-book-match';

const SEARCH_URL = 'https://openlibrary.org/search.json';
const UNPROCESSABLE_ENTITY = 422;
const MIN_QUERY_LENGTH = 3;
const MAX_RESULTS = '10';
const DEFAULT_TIMEOUT_IN_MS = 5_000;
const FIELDS = [
  'key',
  'title',
  'author_name',
  'editions',
  'editions.title',
  'editions.subtitle',
  'editions.isbn',
  'editions.publisher',
  'editions.publish_date',
  'editions.language',
  'editions.cover_i',
].join();

export interface OpenLibraryOptions {
  fetch?: typeof fetch;
  timeoutInMs?: number;
}

export class OpenLibraryMetadataProvider extends MetadataProvider {
  private readonly fetch: typeof fetch;
  private readonly timeoutInMs: number;

  constructor(options: OpenLibraryOptions = {}) {
    super();
    this.fetch = options.fetch ?? fetch;
    this.timeoutInMs = options.timeoutInMs ?? DEFAULT_TIMEOUT_IN_MS;
  }

  async findByIsbn(isbn: Isbn): Promise<Nullish<BookMatch>> {
    const code = isbn.toPrimitives();
    const { docs } = await this.search({ isbn: code });
    const [work] = docs;

    return (
      work &&
      toBookMatch(
        work,
        editionsOf(work).find(edition => edition.isbn?.includes(code)),
      )
    );
  }

  async searchByTitle({ text, language }: TitleSearch): Promise<BookMatch[]> {
    const query = text.trim();
    const { docs } = await this.search(
      {
        [query.length < MIN_QUERY_LENGTH ? 'title' : 'q']: query,
        lang: language,
        limit: MAX_RESULTS,
      },
      { isRejectionEmpty: true },
    );

    return docs
      .map(work => toBookMatch(work, editionsOf(work)[0]))
      .filter(match => match !== undefined);
  }

  private async search(
    params: Record<string, string>,
    { isRejectionEmpty = false } = {},
  ): Promise<OpenLibraryResponse> {
    try {
      const response = await this.fetch(
        `${SEARCH_URL}?${new URLSearchParams({ ...params, fields: FIELDS })}`,
        { signal: AbortSignal.timeout(this.timeoutInMs) },
      );

      if (isRejectionEmpty && response.status === UNPROCESSABLE_ENTITY) {
        return { docs: [] };
      }

      if (!response.ok) {
        throw new Error(`Unexpected status: ${response.status}`);
      }

      return OpenLibraryResponseSchema.validate(await response.json());
    } catch (error) {
      throw new MetadataProviderUnavailableException(OPEN_LIBRARY, error);
    }
  }
}

function editionsOf(work: OpenLibraryWork): OpenLibraryEdition[] {
  return work.editions?.docs ?? [];
}
