import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import type { NestApplication } from '@nestjs/core';

import {
  AddedBookResponseSchema,
  BookMatchesResponseSchema,
  BookResponseSchema,
} from '@owned/catalog-infrastructure';
import { PendingBooksResponseSchema } from '@owned/collection-infrastructure';
import type { UnknownAny } from '@owned/custom-types';

import type { FakeMetadataProvider } from './test-support/fake-metadata-provider.js';
import { callAuth, readCookie, signUp, startTestApp } from './test-support/test-app.js';

const ISBN = '9788466356961';
const OTHER_ISBN = '9788497596671';
const stories = { title: 'Cuentos de casa', authors: ['Ana Pérez'] };

describe('Books added by hand and pending books', () => {
  let app: NestApplication;
  let url: string;
  let provider: FakeMetadataProvider;
  let reader: string;
  let stranger: string;
  let admin: string;

  async function call(method: string, path: string, cookie: string, body?: object) {
    const response = await fetch(`${url}/api/v1/${path}`, {
      method,
      headers: { cookie, ...(body && { 'content-type': 'application/json' }) },
      body: body && JSON.stringify(body),
    });
    const text = await response.text();

    return { status: response.status, body: (text ? JSON.parse(text) : null) as UnknownAny };
  }

  before(async () => {
    const started = await startTestApp();
    ({ app, url, metadataProvider: provider } = started);

    await signUp(url, 'librarian');
    await started.db
      .updateTable('user')
      .set({ role: 'admin' })
      .where('name', '=', 'librarian')
      .execute();
    admin = await readCookie(
      await callAuth(url, 'sign-in/username', { username: 'librarian', password: 'Password1234!' }),
    );
    reader = await signUp(url, 'reader');
    stranger = await signUp(url, 'stranger');
  });

  beforeEach(() => {
    provider.isDown = false;
    provider.editions.clear();
  });

  after(() => app?.close());

  test('are only for signed-in users', async () => {
    assert.equal((await call('POST', 'catalog/books', '', stories)).status, 401);
    assert.equal((await call('GET', 'collection/pending-books', '')).status, 401);
  });

  test('a book added by hand is only for its reader', async () => {
    const added = await call('POST', 'catalog/books', reader, {
      ...stories,
      edition: { isbn: ISBN, publisher: 'Nova', publishedYear: 1990 },
    });
    assert.equal(added.status, 201, JSON.stringify(added.body));
    AddedBookResponseSchema.validate(added.body);
    const { id } = added.body;

    const found = await call('GET', `catalog/books/${id}`, reader);
    BookResponseSchema.validate(found.body);
    assert.equal(found.body.title, stories.title);
    assert.equal((await call('GET', `catalog/editions/${ISBN}`, reader)).body.book.id, id);

    const results = await call('GET', 'catalog/books?text=perez&language=es', reader);
    assert.equal(results.status, 200, JSON.stringify(results.body));
    BookMatchesResponseSchema.validate(results.body);
    assert.equal(results.body[0].isbn, ISBN);

    for (const path of [
      `catalog/books/${id}`,
      `catalog/editions/${ISBN}`,
      `catalog/books/${id}/editions?language=es`,
    ]) {
      assert.equal((await call('GET', path, stranger)).status, 404, path);
    }
    assert.deepEqual(
      (await call('GET', 'catalog/books?text=perez&language=es', stranger)).body,
      [],
    );
    const owned = { bookId: id };
    assert.equal((await call('POST', 'collection/owned-books', stranger, owned)).status, 404);
    assert.equal((await call('POST', 'collection/owned-books', reader, owned)).status, 201);
  });

  test('tells apart the wrong books', async () => {
    const add = async (body: object) =>
      (await call('POST', 'catalog/books', stranger, body)).status;

    assert.equal(await add({ ...stories, edition: { isbn: '9788466356962' } }), 422);
    assert.equal(await add({ ...stories, title: '  ' }), 400);
    assert.equal(await add({ ...stories, title: 'a\u0000b' }), 400);
    assert.equal(await add({ ...stories, authors: [] }), 400);
    assert.equal(await add({ ...stories, isShared: true }), 400);
    assert.equal(await add({ ...stories, edition: { isbn: ISBN, publishedYear: 3 } }), 400);
    assert.equal((await call('GET', 'catalog/books/dune', reader)).status, 400);
  });

  test('a book kept with just its ISBN is completed later on', async () => {
    provider.isDown = true;
    assert.equal((await call('GET', `catalog/editions/${OTHER_ISBN}`, reader)).status, 503);
    const kept = await call('POST', 'collection/owned-books', reader, { isbn: OTHER_ISBN });
    assert.equal(kept.status, 201, JSON.stringify(kept.body));

    const pending = await call('GET', 'collection/pending-books', reader);
    PendingBooksResponseSchema.validate(pending.body);
    assert.deepEqual(pending.body, {
      ownedBooks: [{ id: kept.body.id, isbn: OTHER_ISBN }],
      wantedBooks: [],
    });
    const check = await call('GET', `collection/check?isbn=${OTHER_ISBN}`, reader);
    assert.equal(check.body.ownership, 'this-edition');

    provider.isDown = false;
    provider.editions.set(OTHER_ISBN, {
      book: { source: { provider: 'open-library', bookId: 'OL2W' }, title: 'It', authors: [] },
      edition: { title: 'It' },
    });
    const edition = await call('GET', `catalog/editions/${OTHER_ISBN}`, reader);
    const reference = { bookId: edition.body.book.id, isbn: OTHER_ISBN };
    assert.equal((await call('POST', 'collection/owned-books', reader, reference)).status, 201);

    assert.deepEqual((await call('GET', 'collection/pending-books', reader)).body.ownedBooks, []);
    const { body } = await call(
      'GET',
      `collection/check?${new URLSearchParams(reference)}`,
      reader,
    );
    assert.equal(body.ownedBooks.length, 1);
  });

  test('needs at least a book or an ISBN', async () => {
    assert.equal((await call('GET', 'collection/check', reader)).status, 400);
    assert.equal((await call('POST', 'collection/owned-books', reader, {})).status, 400);
    assert.equal((await call('POST', 'collection/owned-books', reader, { isbn: '1' })).status, 422);
  });

  test('a book added by an admin is for everybody', async () => {
    const isbn = '9788466345347';
    const added = await call('POST', 'catalog/books', admin, {
      title: 'Guía de la biblioteca',
      authors: ['Varios'],
      edition: { isbn },
    });
    assert.equal(added.status, 201, JSON.stringify(added.body));

    assert.equal((await call('GET', `catalog/editions/${isbn}`, stranger)).status, 200);
    const again = { ...stories, edition: { isbn } };
    assert.equal((await call('POST', 'catalog/books', stranger, again)).status, 409);
  });
});
