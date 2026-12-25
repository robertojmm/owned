import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import type { NestApplication } from '@nestjs/core';
import type { Kysely } from 'kysely';

import type { UnknownAny } from '@owned/custom-types';
import type { Database } from '@owned/database';

import type { FakeMetadataProvider } from './test-support/fake-metadata-provider.js';
import type { FakeSummaryProvider } from './test-support/fake-summary-provider.js';
import { callAuth, readCookie, signUp, startTestApp } from './test-support/test-app.js';

const ISBN = '9788497596671';
const ENGLISH =
  'Children of Dune is the third novel in the series, and tells of the twins of Paul Atreides.';
const WIKIPEDIA_ES = {
  language: 'es',
  text: 'Hijos de Dune es una novela de ciencia ficción escrita por Frank Herbert, la tercera de la saga.',
  url: 'https://es.wikipedia.org/wiki/Hijos_de_Dune',
};

describe('Refreshing a book from the admin panel', () => {
  let app: NestApplication;
  let url: string;
  let db: Kysely<Database>;
  let provider: FakeMetadataProvider;
  let summaries: FakeSummaryProvider;
  let admin: string;
  let reader: string;
  let bookId: string;

  async function call(method: string, path: string, cookie: string) {
    const response = await fetch(`${url}/api/v1/${path}`, { method, headers: { cookie } });
    const text = await response.text();

    return { status: response.status, body: (text ? JSON.parse(text) : null) as UnknownAny };
  }

  const synopsis = async () =>
    (await call('GET', `catalog/editions/${ISBN}/information?language=es`, reader)).body;

  before(async () => {
    const started = await startTestApp();
    ({ app, url, db } = started);
    provider = started.metadataProvider;
    summaries = started.summaryProvider;

    await signUp(url, 'keeper');
    await db.updateTable('user').set({ role: 'admin' }).where('username', '=', 'keeper').execute();
    admin = await readCookie(
      await callAuth(url, 'sign-in/username', { username: 'keeper', password: 'Password1234!' }),
    );
    reader = await signUp(url, 'reader');

    provider.editions.set(ISBN, {
      book: {
        source: { provider: 'open-library', bookId: 'OL893519W' },
        title: 'Children of Dune',
        authors: ['Frank Herbert'],
      },
      edition: { title: 'Hijos de Dune' },
    });
    provider.bookInformation.set('OL893519W', { description: ENGLISH });
    provider.editionInformation.set(ISBN, { pageCount: 512 });
    bookId = (await call('GET', `catalog/editions/${ISBN}`, reader)).body.book.id;
  });

  after(() => app?.close());

  test('brings the synopsis from Wikipedia at once, without waiting a month', async () => {
    assert.equal((await synopsis()).description, ENGLISH);
    summaries.summaries.set('OL893519W', [WIKIPEDIA_ES]);
    assert.equal((await synopsis()).description, ENGLISH);

    const { status, body } = await call('POST', `admin/catalog/${bookId}/refresh`, admin);

    assert.equal(status, 200, JSON.stringify(body));
    assert.deepEqual(body, {
      descriptions: [
        { source: 'open-library', language: 'en' },
        { source: 'wikipedia', language: 'es' },
      ],
      editionCount: 1,
    });

    const requestsBefore = provider.requests.length;
    const shown = await synopsis();
    assert.equal(shown.description, WIKIPEDIA_ES.text);
    assert.equal(shown.pageCount, 512);
    assert.deepEqual(provider.requests.slice(requestsBefore), [`information of ${ISBN}`]);

    const overview = (await call('GET', 'admin/overview', admin)).body;
    assert.equal(overview.latestActions[0].action, 'refresh-book');
    assert.equal(overview.latestActions[0].targetName, 'Children of Dune');
  });

  test('is only for reviewers and administrators', async () => {
    assert.equal((await call('POST', `admin/catalog/${bookId}/refresh`, reader)).status, 403);
  });

  test('changes nothing when Open Library does not answer', async () => {
    provider.isDown = true;
    try {
      assert.equal((await call('POST', `admin/catalog/${bookId}/refresh`, admin)).status, 503);
    } finally {
      provider.isDown = false;
    }
    assert.equal((await synopsis()).description, WIKIPEDIA_ES.text);
  });

  test('does not refresh books added by hand', async () => {
    const { body } = await fetch(`${url}/api/v1/catalog/books`, {
      method: 'POST',
      headers: { cookie: admin, 'content-type': 'application/json' },
      body: JSON.stringify({
        title: 'Cuentos',
        authors: ['Ana'],
        edition: { isbn: '9788466356961' },
      }),
    }).then(async response => ({ body: (await response.json()) as UnknownAny }));

    assert.equal((await call('POST', `admin/catalog/${body.id}/refresh`, admin)).status, 404);
  });
});
