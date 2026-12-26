import {
  type BookMatch,
  type BookSource,
  type FoundBook,
  type FoundBookInformation,
  type FoundEdition,
  type FoundEditionInformation,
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
import { OpenLibraryEditionsResponseSchema } from './open-library-editions.response';
import {
  OpenLibraryEditionResponseSchema,
  type OpenLibraryText,
  OpenLibraryWorkResponseSchema,
} from './open-library-information.response';
import { OPEN_LIBRARY, toBookMatch } from './to-book-match';
import { toFoundEditions } from './to-found-editions';

const BASE_URL = 'https://openlibrary.org';
const WORK_ID = /^OL\d+W$/;
const MAX_EDITIONS = 500;
const UNPROCESSABLE_ENTITY = 422;
const NOT_FOUND = 404;
const MIN_QUERY_LENGTH = 3;
const MAX_RESULTS = '10';
const DEFAULT_TIMEOUT_IN_MS = 5_000;
const FIELDS = [
  'key',
  'title',
  'author_name',
  'cover_i',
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
      .map(work => toBookMatch(work, editionsOf(work)[0], { lendsWorkCover: true }))
      .filter(match => match !== undefined);
  }

  async findBook(source: BookSource): Promise<Nullish<FoundBook>> {
    if (!isWork(source)) {
      return undefined;
    }

    const { docs } = await this.search({ q: `key:/works/${source.bookId}` });
    const [work] = docs;

    return work && toBookMatch(work, undefined)?.book;
  }

  async findEditions({ source, title }: FoundBook): Promise<FoundEdition[]> {
    if (!isWork(source)) {
      return [];
    }

    const { entries } = await this.request(
      `works/${source.bookId}/editions.json?limit=${MAX_EDITIONS}`,
      async response => OpenLibraryEditionsResponseSchema.validate(await response.json()),
    );

    return toFoundEditions(entries, title);
  }

  async findBookInformation(source: BookSource): Promise<Nullish<FoundBookInformation>> {
    if (!isWork(source)) {
      return undefined;
    }

    const work = await this.request(
      `works/${source.bookId}.json`,
      async response => OpenLibraryWorkResponseSchema.validate(await response.json()),
      { whenMissing: null },
    );

    if (!work) {
      return undefined;
    }

    return {
      description: textOf(work.description),
      firstPublishDate: work.first_publish_date,
    };
  }

  async findEditionInformation(isbn: Isbn): Promise<Nullish<FoundEditionInformation>> {
    const edition = await this.request(
      `isbn/${isbn.toPrimitives()}.json`,
      async response => OpenLibraryEditionResponseSchema.validate(await response.json()),
      { whenMissing: null },
    );

    if (!edition) {
      return undefined;
    }

    return {
      description: textOf(edition.description),
      pageCount: edition.number_of_pages,
      physicalFormat: edition.physical_format,
      series: edition.series,
    };
  }

  private search(
    params: Record<string, string>,
    { isRejectionEmpty = false } = {},
  ): Promise<OpenLibraryResponse> {
    return this.request(
      `search.json?${new URLSearchParams({ ...params, fields: FIELDS })}`,
      async response => OpenLibraryResponseSchema.validate(await response.json()),
      isRejectionEmpty ? { whenRejected: { docs: [] } } : {},
    );
  }

  private async request<Body>(
    path: string,
    read: (response: Response) => Promise<Body>,
    { whenRejected, whenMissing }: { whenRejected?: Body; whenMissing?: Body } = {},
  ): Promise<Body> {
    try {
      const response = await this.fetch(`${BASE_URL}/${path}`, {
        signal: AbortSignal.timeout(this.timeoutInMs),
      });

      if (whenRejected && response.status === UNPROCESSABLE_ENTITY) {
        return whenRejected;
      }
      if (whenMissing !== undefined && response.status === NOT_FOUND) {
        return whenMissing;
      }
      if (!response.ok) {
        throw new Error(`Unexpected status: ${response.status}`);
      }

      return await read(response);
    } catch (error) {
      throw new MetadataProviderUnavailableException(OPEN_LIBRARY, error);
    }
  }
}

function isWork({ provider, bookId }: BookSource): boolean {
  return provider === OPEN_LIBRARY && WORK_ID.test(bookId);
}

function editionsOf(work: OpenLibraryWork): OpenLibraryEdition[] {
  return work.editions?.docs ?? [];
}

function textOf(text: OpenLibraryText): Nullish<string> {
  return typeof text === 'string' ? text : text?.value;
}
