import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import type { NestApplication } from '@nestjs/core';

import { BookMatchesResponseSchema, EditionResponseSchema } from '@owned/catalog-infrastructure';
import type { UnknownAny } from '@owned/custom-types';

import type { FakeMetadataProvider } from './test-support/fake-metadata-provider.js';
import { callAuth, startTestApp } from './test-support/test-app.js';

const ISBN = '9788466356961';

const duneMessiah = {
  book: {
    source: { provider: 'open-library', bookId: 'OL893461W' },
    title: 'Dune Messiah',
    authors: ['Frank Herbert'],
  },
  edition: { title: 'El mesías de Dune', publisher: 'Debolsillo', publishedYear: 2021 },
};

describe('Catalog API', () => {
  let app: NestApplication;
  let url: string;
  let provider: FakeMetadataProvider;
  let cookie: string;

  async function get(path: string, headers: Record<string, string> = { cookie }) {
    const response = await fetch(`${url}/api/v1/catalog/${path}`, { headers });

    return { status: response.status, body: (await response.json()) as UnknownAny };
  }

  before(async () => {
    ({ app, url, metadataProvider: provider } = await startTestApp());

    const signedUp = await callAuth(url, 'sign-up/email', {
      username: 'reader',
      name: 'reader',
      password: 'Password1234!',
    });
    assert.equal(signedUp.status, 200, await signedUp.text());
    cookie = signedUp.headers
      .getSetCookie()
      .map(value => value.split(';')[0])
      .join('; ');
  });

  beforeEach(() => {
    provider.requests.length = 0;
    provider.isDown = false;
    provider.editions.clear();
  });

  after(() => app?.close());

  test('is only for signed-in users', async () => {
    assert.equal((await get(`editions/${ISBN}`, {})).status, 401);
    assert.equal((await get('books?text=dune&language=es', {})).status, 401);
    assert.deepEqual(provider.requests, []);
  });

  test('finds an edition, asking the provider only the first time', async () => {
    provider.editions.set(ISBN, duneMessiah);

    const first = await get(`editions/${ISBN}`);
    const second = await get('editions/978-84-663-5696-1');

    assert.equal(first.status, 200, JSON.stringify(first.body));
    EditionResponseSchema.validate(first.body);
    assert.equal(first.body.title, 'El mesías de Dune');
    assert.equal(first.body.book.title, 'Dune Messiah');
    assert.deepEqual(second.body, first.body);
    assert.deepEqual(provider.requests, [ISBN]);
  });

  test('tells apart not found, not an ISBN and not available', async () => {
    assert.equal((await get('editions/9788466394697')).status, 404);
    assert.equal((await get('editions/9788466394698')).status, 422);

    provider.isDown = true;
    assert.equal((await get('editions/9788466394697')).status, 503);
    assert.equal((await get('books?text=dune&language=es')).status, 503);
  });

  test('searches books', async () => {
    provider.editions.set(ISBN, duneMessiah);

    const { status, body } = await get('books?text=mes%C3%ADas&language=es');

    assert.equal(status, 200, JSON.stringify(body));
    BookMatchesResponseSchema.validate(body);
    assert.deepEqual(body, [duneMessiah]);
    assert.deepEqual(provider.requests, [{ text: 'mesías', language: 'es' }]);
  });

  test('rejects searches that make no sense without asking the provider', async () => {
    for (const query of [
      '',
      'text=dune',
      'language=es',
      'text=d&language=es',
      'text=%20%20%20&language=es',
      'text=dune&language=spanish',
      'text=dune&language=es&more=1',
    ]) {
      assert.equal((await get(`books?${query}`)).status, 400, query);
    }
    assert.deepEqual(provider.requests, []);
  });
});
