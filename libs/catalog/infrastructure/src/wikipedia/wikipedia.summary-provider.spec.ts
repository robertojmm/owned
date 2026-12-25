import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';

import { MetadataProviderUnavailableException } from '@owned/catalog-application';

import { WikipediaSummaryProvider } from './wikipedia.summary-provider';

const DUNE = {
  source: { provider: 'open-library', bookId: 'OL893414W' },
  title: 'Dune',
  authors: ['Frank Herbert'],
};
const DUNE_MESSIAH = {
  source: { provider: 'open-library', bookId: 'OL893461W' },
  title: 'Dune Messiah',
  authors: ['Frank Herbert'],
};

type Answer = string | number | Record<string, unknown>;

const fixture = (name: string) => readFileSync(join(__dirname, 'fixtures', `${name}.json`), 'utf8');

function fakeFetch(answers: Record<string, Answer>) {
  const requests: { url: string; userAgent: string | null }[] = [];
  const fetch = async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    requests.push({ url, userAgent: new Headers(init?.headers).get('User-Agent') });
    const key = Object.keys(answers).find(part => url.includes(part));
    const answer = key === undefined ? 404 : answers[key];

    if (typeof answer === 'number') {
      return new Response('{}', { status: answer });
    }

    const body = typeof answer === 'string' ? fixture(answer) : JSON.stringify(answer);

    return new Response(body, { headers: { 'Content-Type': 'application/json' } });
  };

  return { fetch: fetch as typeof globalThis.fetch, requests };
}

const ANSWERS: Record<string, Answer> = {
  'srsearch=haswbstatement%3AP648%3DOL893414W': 'search-work-dune',
  'srsearch=haswbstatement%3AP648%3DOL893461W': 'search-work-dune-messiah',
  'srsearch=Dune+haswbstatement%3AP50': 'search-title-dune',
  'srsearch=Dune+Messiah+haswbstatement%3AP50': 'search-title-dune-messiah',
  'ids=Q190192%7CQ6095696': 'entities-dune-candidates',
  'ids=Q190192&': 'entities-dune',
  'ids=Q437383%7C': 'entities-dune-messiah-candidates',
  'ids=Q7934&': 'entities-frank-herbert',
  'entity=Q190192&': 'claims-dune',
  'entity=Q437383&': 'claims-dune-messiah',
  'es.wikipedia.org/api/rest_v1/page/summary/Dune': 'summary-es-dune',
  'en.wikipedia.org/api/rest_v1/page/summary/Dune_(novel)': 'summary-en-dune',
  'es.wikipedia.org/api/rest_v1/page/summary/El_mes%C3%ADas_de_Dune': 'summary-es-dune-messiah',
  'en.wikipedia.org/api/rest_v1/page/summary/Dune_Messiah': 'summary-en-dune-messiah',
};

const urlsOf = (summaries: { language: string; url: string }[]) =>
  summaries.map(({ language, url }) => ({ language, url }));

describe('WikipediaSummaryProvider', () => {
  test('finds what Wikipedia says about a book, in Spanish and English', async () => {
    const { fetch, requests } = fakeFetch(ANSWERS);
    const summaries = await new WikipediaSummaryProvider({ fetch }).findSummaries(DUNE);

    assert.deepEqual(urlsOf(summaries), [
      { language: 'es', url: 'https://es.wikipedia.org/wiki/Dune' },
      { language: 'en', url: 'https://en.wikipedia.org/wiki/Dune_(novel)' },
    ]);
    assert.match(summaries[0]?.text ?? '', /^Dune es una novela épica de ciencia ficción/);
    assert.match(summaries[1]?.text ?? '', /^Dune is a 1965 science fiction novel/);
    assert.ok(
      requests.every(
        ({ userAgent }) => userAgent === 'OwnedCatalog/1.0 (https://owned-library.vercel.app)',
      ),
    );
  });

  test('looks the book up by title and author when Wikidata does not know its Open Library id', async () => {
    const { fetch, requests } = fakeFetch(ANSWERS);

    await new WikipediaSummaryProvider({ fetch }).findSummaries(DUNE);

    assert.ok(requests[0]?.url.includes('haswbstatement%3AP648%3DOL893414W'));
    assert.ok(requests[1]?.url.includes('srsearch=Dune+haswbstatement%3AP50'));
  });

  test('does not trust an Open Library id that Wikidata gives to another book', async () => {
    const { fetch } = fakeFetch(ANSWERS);
    const summaries = await new WikipediaSummaryProvider({ fetch }).findSummaries(DUNE_MESSIAH);

    assert.deepEqual(urlsOf(summaries), [
      { language: 'es', url: 'https://es.wikipedia.org/wiki/El_mes%C3%ADas_de_Dune' },
      { language: 'en', url: 'https://en.wikipedia.org/wiki/Dune_Messiah' },
    ]);
  });

  test('finds nothing when the author is not the one of the book', async () => {
    const { fetch, requests } = fakeFetch(ANSWERS);

    assert.deepEqual(
      await new WikipediaSummaryProvider({ fetch }).findSummaries({
        ...DUNE,
        authors: ['Isaac Asimov'],
      }),
      [],
    );
    assert.ok(requests.every(({ url }) => !url.includes('wikipedia.org')));
  });

  test('does not ask about books that do not come from Open Library', async () => {
    const { fetch, requests } = fakeFetch(ANSWERS);
    const provider = new WikipediaSummaryProvider({ fetch });

    assert.deepEqual(
      await provider.findSummaries({ ...DUNE, source: { provider: 'manual', bookId: 'x' } }),
      [],
    );
    assert.deepEqual(
      await provider.findSummaries({
        ...DUNE,
        source: { provider: 'open-library', bookId: 'OL1M' },
      }),
      [],
    );
    assert.equal(requests.length, 0);
  });

  test('leaves out articles that are missing or only list other pages', async () => {
    const { fetch } = fakeFetch({
      ...ANSWERS,
      'es.wikipedia.org/api/rest_v1/page/summary/Dune': 404,
      'en.wikipedia.org/api/rest_v1/page/summary/Dune_(novel)': {
        type: 'disambiguation',
        extract: 'Dune may refer to:',
        content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Dune' } },
      },
    });

    assert.deepEqual(await new WikipediaSummaryProvider({ fetch }).findSummaries(DUNE), []);
  });

  test('tells when Wikidata is too busy to answer', async () => {
    const { fetch } = fakeFetch({
      ...ANSWERS,
      'srsearch=Dune+haswbstatement%3AP50': {
        error: { code: 'cirrussearch-too-busy-error', info: 'Search is currently too busy.' },
      },
    });

    await assert.rejects(
      new WikipediaSummaryProvider({ fetch }).findSummaries(DUNE),
      MetadataProviderUnavailableException,
    );
  });

  test('tells when Wikipedia does not answer', async () => {
    const { fetch } = fakeFetch({
      ...ANSWERS,
      'es.wikipedia.org/api/rest_v1/page/summary/Dune': 503,
    });

    await assert.rejects(
      new WikipediaSummaryProvider({ fetch }).findSummaries(DUNE),
      MetadataProviderUnavailableException,
    );
  });
});
