import {
  type FoundBook,
  type FoundSummary,
  MetadataProviderUnavailableException,
  SummaryProvider,
} from '@owned/catalog-application';
import { WIKIPEDIA_LANGUAGES } from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';

import { OPEN_LIBRARY } from '../open-library/to-book-match';
import {
  WikidataClaimsResponseSchema,
  WikidataEntitiesResponseSchema,
  type WikidataEntity,
  WikidataSearchResponseSchema,
  WikipediaSummaryResponseSchema,
} from './wikipedia.responses';

export const WIKIPEDIA = 'wikipedia';

const WIKIDATA_API = 'https://www.wikidata.org/w/api.php';
const USER_AGENT = 'OwnedCatalog/1.0 (https://owned-library.vercel.app)';
const WORK_ID = /^OL\d+W$/;
const ITEM_ID = /^Q\d+$/;
const AUTHOR = 'P50';
const LABEL_LANGUAGES = [...WIKIPEDIA_LANGUAGES, 'mul'];
const MAX_CANDIDATES = 5;
const NOT_FOUND = 404;
const DEFAULT_TIMEOUT_IN_MS = 4_000;

export interface WikipediaOptions {
  fetch?: typeof fetch;
  timeoutInMs?: number;
}

export class WikipediaSummaryProvider extends SummaryProvider {
  private readonly fetch: typeof fetch;
  private readonly timeoutInMs: number;

  constructor(options: WikipediaOptions = {}) {
    super();
    this.fetch = options.fetch ?? fetch;
    this.timeoutInMs = options.timeoutInMs ?? DEFAULT_TIMEOUT_IN_MS;
  }

  async findSummaries({ source, title, authors }: FoundBook): Promise<FoundSummary[]> {
    if (source.provider !== OPEN_LIBRARY || !WORK_ID.test(source.bookId) || !simplify(title)) {
      return [];
    }

    const item = await this.findItem(source.bookId, title, authors);

    if (!item) {
      return [];
    }

    const summaries = await Promise.all(
      WIKIPEDIA_LANGUAGES.map(language => {
        const article = item.sitelinks?.[`${language}wiki`]?.title;

        return article ? this.findSummary(language, article) : undefined;
      }),
    );

    return summaries.filter((summary): summary is FoundSummary => summary !== undefined);
  }

  private async findItem(
    workId: string,
    title: string,
    authors: readonly string[],
  ): Promise<Nullish<WikidataEntity>> {
    const byWork = await this.search(`haswbstatement:P648=${workId}`);
    const found = await this.pick(byWork, title, authors);

    if (found) {
      return found;
    }

    const byTitle = await this.search(`${title} haswbstatement:${AUTHOR}`);

    return this.pick(
      byTitle.filter(id => !byWork.includes(id)),
      title,
      authors,
    );
  }

  private async pick(
    ids: string[],
    title: string,
    authors: readonly string[],
  ): Promise<Nullish<WikidataEntity>> {
    if (ids.length === 0) {
      return undefined;
    }

    const entities = await this.entities(ids, 'labels|aliases|sitelinks');
    const candidates = ids
      .map(id => entities[id])
      .filter((entity): entity is WikidataEntity => entity !== undefined)
      .filter(entity => hasArticle(entity) && isTitled(entity, title));
    const surnames = new Set(authors.map(surnameOf).filter(Boolean));

    for (const candidate of candidates) {
      const authorIds = await this.authorsOf(candidate.id);
      const people = authorIds.length > 0 ? await this.entities(authorIds, 'labels') : {};

      if (authorIds.some(id => namesOf(people[id]).some(name => surnames.has(surnameOf(name))))) {
        return candidate;
      }
    }

    return undefined;
  }

  private async authorsOf(item: string): Promise<string[]> {
    const params = new URLSearchParams({
      action: 'wbgetclaims',
      entity: item,
      property: AUTHOR,
      format: 'json',
      formatversion: '2',
    });
    const { claims } = await this.request(`${WIKIDATA_API}?${params}`, async response =>
      WikidataClaimsResponseSchema.validate(await response.json()),
    );

    return (claims[AUTHOR] ?? [])
      .map(claim => claim.mainsnak.datavalue?.value.id ?? '')
      .filter(id => ITEM_ID.test(id));
  }

  private async search(text: string): Promise<string[]> {
    const params = new URLSearchParams({
      action: 'query',
      list: 'search',
      srsearch: text,
      srlimit: String(MAX_CANDIDATES),
      srprop: '',
      format: 'json',
      formatversion: '2',
    });
    const { query } = await this.request(`${WIKIDATA_API}?${params}`, async response =>
      WikidataSearchResponseSchema.validate(await response.json()),
    );

    return query.search.map(found => found.title).filter(id => ITEM_ID.test(id));
  }

  private async entities(ids: string[], props: string): Promise<Record<string, WikidataEntity>> {
    const params = new URLSearchParams({
      action: 'wbgetentities',
      ids: ids.join('|'),
      props,
      languages: LABEL_LANGUAGES.join('|'),
      sitefilter: WIKIPEDIA_LANGUAGES.map(language => `${language}wiki`).join('|'),
      format: 'json',
      formatversion: '2',
    });
    const { entities } = await this.request(`${WIKIDATA_API}?${params}`, async response =>
      WikidataEntitiesResponseSchema.validate(await response.json()),
    );

    return entities;
  }

  private async findSummary(language: string, article: string): Promise<Nullish<FoundSummary>> {
    const page = encodeURIComponent(article.replaceAll(' ', '_'));
    const summary = await this.request(
      `https://${language}.wikipedia.org/api/rest_v1/page/summary/${page}`,
      async response =>
        response.status === NOT_FOUND
          ? undefined
          : WikipediaSummaryResponseSchema.validate(await response.json()),
      { isMissingExpected: true },
    );
    const url = summary?.content_urls?.desktop.page;

    if (summary?.type !== 'standard' || !summary.extract || !url) {
      return undefined;
    }

    return { language, text: summary.extract, url };
  }

  private async request<Body>(
    url: string,
    read: (response: Response) => Promise<Body>,
    { isMissingExpected = false } = {},
  ): Promise<Body> {
    try {
      const response = await this.fetch(url, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
        signal: AbortSignal.timeout(this.timeoutInMs),
      });

      if (!response.ok && !(isMissingExpected && response.status === NOT_FOUND)) {
        throw new Error(`Unexpected status: ${response.status}`);
      }

      return await read(response);
    } catch (error) {
      throw new MetadataProviderUnavailableException(WIKIPEDIA, error);
    }
  }
}

function hasArticle(entity: WikidataEntity): boolean {
  return WIKIPEDIA_LANGUAGES.some(language => entity.sitelinks?.[`${language}wiki`]);
}

function isTitled(entity: WikidataEntity, title: string): boolean {
  const wanted = new Set([simplify(title), simplify(title.split(':')[0] ?? '')]);
  const names = [
    ...namesOf(entity),
    ...Object.values(entity.sitelinks ?? {}).map(sitelink => sitelink.title),
  ];

  return names.some(name => wanted.has(simplify(name)));
}

function namesOf(entity: Nullish<WikidataEntity>): string[] {
  return [
    ...Object.values(entity?.labels ?? {}).map(label => label.value),
    ...Object.values(entity?.aliases ?? {}).flatMap(aliases => aliases.map(alias => alias.value)),
  ];
}

function simplify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\s*\([^)]*\)\s*$/u, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function surnameOf(name: string): string {
  return simplify(name).split(' ').at(-1) ?? '';
}
