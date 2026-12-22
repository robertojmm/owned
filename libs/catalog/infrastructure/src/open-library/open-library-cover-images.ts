import {
  type CoverImage,
  CoverImages,
  CoversUnavailableException,
} from '@owned/catalog-application';
import type { Nullish } from '@owned/custom-types';

const BASE_URL = 'https://covers.openlibrary.org/b/id';
const NOT_FOUND = 404;
const MAX_BYTES = 2_000_000;
const DEFAULT_TIMEOUT_IN_MS = 8_000;

export interface OpenLibraryCoverOptions {
  fetch?: typeof fetch;
  timeoutInMs?: number;
}

export class OpenLibraryCoverImages extends CoverImages {
  private readonly fetch: typeof fetch;
  private readonly timeoutInMs: number;

  constructor(options: OpenLibraryCoverOptions = {}) {
    super();
    this.fetch = options.fetch ?? fetch;
    this.timeoutInMs = options.timeoutInMs ?? DEFAULT_TIMEOUT_IN_MS;
  }

  async find(coverId: number): Promise<Nullish<CoverImage>> {
    try {
      const response = await this.fetch(`${BASE_URL}/${coverId}-M.jpg?default=false`, {
        signal: AbortSignal.timeout(this.timeoutInMs),
      });

      if (response.status === NOT_FOUND) {
        return undefined;
      }
      if (!response.ok) {
        throw new Error(`Unexpected status: ${response.status}`);
      }

      const contentType = response.headers.get('content-type')?.split(';')[0]?.trim() ?? '';

      if (!contentType.startsWith('image/')) {
        throw new Error(`Not an image: '${contentType}'`);
      }

      const bytes = new Uint8Array(await response.arrayBuffer());

      if (bytes.length === 0 || bytes.length > MAX_BYTES) {
        throw new Error(`Unexpected size: ${bytes.length} bytes`);
      }

      return { contentType, bytes };
    } catch (error) {
      throw new CoversUnavailableException(error);
    }
  }
}
