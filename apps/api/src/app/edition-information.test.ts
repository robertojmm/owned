import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import type { NestApplication } from '@nestjs/core';

import { EditionInformationResponseSchema } from '@owned/catalog-infrastructure';
import type { UnknownAny } from '@owned/custom-types';

import type { FakeMetadataProvider } from './test-support/fake-metadata-provider.js';
import { signUp, startTestApp } from './test-support/test-app.js';

const PAPERBACK = '9788466356961';
const HARDCOVER = '9788497596671';
const UNKNOWN = '9788466394697';
const SPANISH =
  'Paul Atreides se ha convertido en emperador del universo conocido, pero su poder es más de lo que un hombre puede soportar.';
const ENGLISH =
  'Dune Messiah continues the story of Paul Atreides, better known and feared as the man christened Muad Dib.';

describe('Edition information API', () => {
  let app: NestApplication;
  let url: string;
  let reader: string;
  let provider: FakeMetadataProvider;

  async function call(path: string, cookie = reader) {
    const response = await fetch(`${url}/api/v1/${path}`, { headers: { cookie } });
    const text = await response.text();

    return { status: response.status, body: (text ? JSON.parse(text) : null) as UnknownAny };
  }

  const informationOf = (isbn: string, language = 'es') =>
    call(`catalog/editions/${isbn}/information?language=${language}`);

  const asked = () =>
    provider.requests.filter(request => String(request).startsWith('information'));

  before(async () => {
    const started = await startTestApp();
    ({ app, url } = started);
    provider = started.metadataProvider;

    const book = {
      source: { provider: 'open-library', bookId: 'OL893461W' },
      title: 'Dune Messiah',
      authors: ['Frank Herbert'],
    };
    provider.editions.set(PAPERBACK, { book, edition: { title: 'El mesías de Dune' } });
    provider.editions.set(HARDCOVER, { book, edition: { title: 'El mesías de Dune' } });
    provider.bookInformation.set('OL893461W', {
      description: `**${ENGLISH}**\r\n\r\n----------\r\nAlso contained in: [Dune](https://x)`,
      firstPublishDate: 'October 1969',
    });
    provider.editionInformation.set(PAPERBACK, {
      description: SPANISH,
      pageCount: 304,
      physicalFormat: 'mass market paperback',
      series: ['Las crónicas de Dune ; 2'],
    });

    reader = await signUp(url, 'reader');
    for (const isbn of [PAPERBACK, HARDCOVER]) {
      assert.equal((await call(`catalog/editions/${isbn}`)).status, 200);
    }
  });

  after(() => app?.close());

  test('is only for signed-in users', async () => {
    assert.equal(
      (await call(`catalog/editions/${PAPERBACK}/information?language=es`, '')).status,
      401,
    );
  });

  test('tells about the edition and its book, in the language of the reader', async () => {
    const { status, body } = await informationOf(PAPERBACK);

    assert.equal(status, 200, JSON.stringify(body));
    assert.deepEqual(EditionInformationResponseSchema.validate(body), {
      description: SPANISH,
      descriptionLanguage: 'es',
      firstPublishedYear: 1969,
      pageCount: 304,
      format: 'pocket',
      series: 'Las crónicas de Dune, 2',
    });
    assert.equal((await informationOf(PAPERBACK, 'en')).body.description, ENGLISH);
  });

  test('asks Open Library once for each book and each edition', async () => {
    const before = asked().length;

    await informationOf(PAPERBACK);
    const { body } = await informationOf(HARDCOVER);

    assert.deepEqual(body, {
      description: ENGLISH,
      descriptionLanguage: 'en',
      firstPublishedYear: 1969,
    });
    assert.deepEqual(asked().slice(before), [`information of ${HARDCOVER}`]);
  });

  test('is not found for editions out of the catalog', async () => {
    assert.equal((await informationOf(UNKNOWN)).status, 404);
  });

  test('needs a language and an ISBN', async () => {
    assert.equal((await call(`catalog/editions/${PAPERBACK}/information`)).status, 400);
    assert.equal((await informationOf('nope')).status, 422);
  });

  test('tells when Open Library does not answer and nothing was kept', async () => {
    provider.editions.set('9780441013593', {
      book: { source: { provider: 'open-library', bookId: 'OL2W' }, title: 'Other', authors: [] },
      edition: { title: 'Other' },
    });
    assert.equal((await call('catalog/editions/9780441013593')).status, 200);

    provider.isDown = true;
    try {
      assert.equal((await informationOf('9780441013593')).status, 503);
      assert.equal((await informationOf(PAPERBACK)).status, 200);
    } finally {
      provider.isDown = false;
    }
  });
});
