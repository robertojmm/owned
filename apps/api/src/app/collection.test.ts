import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import type { NestApplication } from '@nestjs/core';

import { CheckResponseSchema } from '@owned/collection-infrastructure';
import type { UnknownAny } from '@owned/custom-types';

import { signUp as signUpThroughInvitation, startTestApp } from './test-support/test-app.js';

const PAPERBACK = '9788466356961';
const HARDCOVER = '9788497596671';
const UNKNOWN_ID = '3f2a8f3e-94a5-4d0e-9d0a-0f6a1f6f2b11';

describe('Collection API', () => {
  let app: NestApplication;
  let url: string;
  let reader: string;
  let stranger: string;
  let bookId: string;

  async function call(method: string, path: string, cookie: string, body?: object) {
    const response = await fetch(`${url}/api/v1/${path}`, {
      method,
      headers: { cookie, ...(body && { 'content-type': 'application/json' }) },
      body: body && JSON.stringify(body),
    });
    const text = await response.text();

    return { status: response.status, body: (text ? JSON.parse(text) : null) as UnknownAny };
  }

  function signUp(username: string): Promise<string> {
    return signUpThroughInvitation(url, username);
  }

  async function check(cookie: string, isbn: string) {
    const { status, body } = await call(
      'GET',
      `collection/check?bookId=${bookId}&isbn=${isbn}`,
      cookie,
    );
    assert.equal(status, 200, JSON.stringify(body));
    CheckResponseSchema.validate(body);

    return body;
  }

  before(async () => {
    const started = await startTestApp();
    ({ app, url } = started);

    const book = {
      source: { provider: 'open-library', bookId: 'OL893461W' },
      title: 'Dune Messiah',
      authors: ['Frank Herbert'],
    };
    for (const isbn of [PAPERBACK, HARDCOVER]) {
      started.metadataProvider.editions.set(isbn, {
        book,
        edition: { title: 'El mesías de Dune' },
      });
    }

    reader = await signUp('reader');
    stranger = await signUp('stranger');
    for (const isbn of [PAPERBACK, HARDCOVER]) {
      bookId = (await call('GET', `catalog/editions/${isbn}`, reader)).body.book.id;
    }
  });

  after(() => app?.close());

  test('is only for signed-in users', async () => {
    for (const [method, path] of [
      ['GET', `collection/check?bookId=${bookId}`],
      ['POST', 'collection/owned-books'],
      ['POST', 'collection/wanted-books'],
      ['POST', 'collection/owned-books/bulk'],
      ['POST', 'collection/wanted-books/bulk'],
      ['DELETE', `collection/owned-books/${UNKNOWN_ID}`],
      ['DELETE', `collection/wanted-books/${UNKNOWN_ID}`],
    ]) {
      assert.equal((await call(method, path, '')).status, 401, `${method} ${path}`);
    }
  });

  test('goes from wanting a book to owning it, and back', async () => {
    const wanted = await call('POST', 'collection/wanted-books', reader, { bookId });
    assert.equal(wanted.status, 201, JSON.stringify(wanted.body));
    assert.deepEqual(await check(reader, PAPERBACK), {
      ownership: 'not-owned',
      isWanted: true,
      formats: [],
      ownedBooks: [],
      wantedBooks: [{ id: wanted.body.id }],
    });

    const owned = await call('POST', 'collection/owned-books', reader, {
      bookId,
      isbn: PAPERBACK,
    });
    assert.equal(owned.status, 201, JSON.stringify(owned.body));
    assert.deepEqual(await check(reader, PAPERBACK), {
      ownership: 'this-edition',
      isWanted: false,
      formats: ['paper'],
      ownedBooks: [{ id: owned.body.id, isbn: PAPERBACK, formats: ['paper'] }],
      wantedBooks: [],
    });
    assert.equal((await check(reader, HARDCOVER)).ownership, 'another-edition');

    const both = await call('POST', 'collection/owned-books', reader, {
      bookId,
      isbn: PAPERBACK,
      formats: ['ebook', 'paper'],
    });
    assert.equal(both.status, 201, JSON.stringify(both.body));
    assert.equal(both.body.id, owned.body.id);
    assert.deepEqual((await check(reader, HARDCOVER)).formats, ['paper', 'ebook']);
    const shelf = await call('GET', 'collection/owned-books', reader);
    assert.deepEqual(shelf.body[0].entries[0].formats, ['paper', 'ebook']);
    assert.equal(
      (
        await call('POST', 'collection/owned-books', reader, {
          bookId,
          isbn: PAPERBACK,
          formats: [],
        })
      ).status,
      400,
    );
    assert.equal((await check(stranger, PAPERBACK)).ownership, 'not-owned');

    const path = `collection/owned-books/${owned.body.id}`;
    assert.equal((await call('DELETE', path, stranger)).status, 204);
    assert.equal((await check(reader, PAPERBACK)).ownership, 'this-edition');
    assert.equal((await call('DELETE', path, reader)).status, 204);
    assert.equal((await check(reader, PAPERBACK)).ownership, 'not-owned');
  });

  test('does not let anybody want what they own', async () => {
    const book = { bookId, isbn: HARDCOVER };
    await call('POST', 'collection/owned-books', stranger, book);

    assert.equal((await call('POST', 'collection/wanted-books', stranger, book)).status, 409);
  });

  test('tells apart the wrong requests', async () => {
    const add = async (body: object) =>
      (await call('POST', 'collection/owned-books', reader, body)).status;

    assert.equal(await add({ bookId: UNKNOWN_ID }), 404);
    assert.equal(await add({ bookId, isbn: '9788466345347' }), 404);
    assert.equal(await add({ bookId, isbn: '9788466356962' }), 422);
    assert.equal(await add({ bookId: 'dune' }), 400);
    assert.equal(await add({}), 400);
    assert.equal(await add({ bookId, userId: UNKNOWN_ID }), 400);
    assert.equal((await call('DELETE', 'collection/owned-books/dune', reader)).status, 400);
  });
});
