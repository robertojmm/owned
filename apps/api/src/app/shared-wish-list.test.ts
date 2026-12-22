import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import type { NestApplication } from '@nestjs/core';

import {
  SHARED_WISH_LIST_LIMIT,
  SharedWishListResponseSchema,
  WishListShareResponseSchema,
} from '@owned/collection-infrastructure';
import type { UnknownAny } from '@owned/custom-types';

import { signUp, startTestApp } from './test-support/test-app.js';

const PAPERBACK = '9788466356961';
const PENDING = '9788497596671';

describe('Shared wish lists API', () => {
  let app: NestApplication;
  let url: string;
  let reader: string;
  let stranger: string;
  let bookId: string;
  let lastIp = 0;

  async function call(
    method: string,
    path: string,
    cookie: string,
    { body, ip = `10.1.0.${++lastIp}` }: { body?: object; ip?: string } = {},
  ) {
    const response = await fetch(`${url}/api/v1/${path}`, {
      method,
      headers: {
        cookie,
        'x-real-ip': ip,
        ...(body && { 'content-type': 'application/json' }),
      },
      body: body && JSON.stringify(body),
    });
    const text = await response.text();

    return {
      status: response.status,
      headers: response.headers,
      text,
      body: (text ? JSON.parse(text) : null) as UnknownAny,
    };
  }

  async function share(cookie: string): Promise<string> {
    const { status, body } = await call('POST', 'collection/wish-list-share', cookie);
    assert.equal(status, 201, JSON.stringify(body));

    return WishListShareResponseSchema.validate(body).token ?? '';
  }

  const open = (token: string, ip?: string) =>
    call('GET', `shared-wish-lists/${encodeURIComponent(token)}`, '', { ip });

  before(async () => {
    const started = await startTestApp();
    ({ app, url } = started);

    started.metadataProvider.editions.set(PAPERBACK, {
      book: {
        source: { provider: 'open-library', bookId: 'OL893461W' },
        title: 'Dune Messiah',
        authors: ['Frank Herbert'],
      },
      edition: { title: 'El mesías de Dune', publisher: 'Debolsillo', publishedYear: 2019 },
    });
    reader = await signUp(url, 'AnaReads');
    stranger = await signUp(url, 'stranger');
    bookId = (await call('GET', `catalog/editions/${PAPERBACK}`, reader)).body.book.id;

    for (const body of [{ bookId }, { bookId, isbn: PAPERBACK }, { isbn: PENDING }]) {
      const added = await call('POST', 'collection/wanted-books', reader, { body });
      assert.equal(added.status, 201, JSON.stringify(added.body));
    }
    await call('POST', 'collection/owned-books', stranger, { body: { bookId } });
  });

  after(() => app?.close());

  test('is shared and stopped only by its signed-in owner', async () => {
    for (const method of ['GET', 'POST', 'DELETE']) {
      assert.equal((await call(method, 'collection/wish-list-share', '')).status, 401, method);
    }
  });

  test('is not shared until its owner shares it', async () => {
    const { status, body } = await call('GET', 'collection/wish-list-share', stranger);

    assert.equal(status, 200);
    assert.deepEqual(body, {});
  });

  test('shows the wishes to anyone with the link, and nothing else', async () => {
    const token = await share(reader);
    const { status, headers, text, body } = await open(token);

    assert.equal(status, 200, text);
    assert.deepEqual(SharedWishListResponseSchema.validate(body), {
      ownerName: 'AnaReads',
      wishes: [
        {
          authors: [],
          editions: [{ isbn: PENDING }],
        },
        {
          title: 'El mesías de Dune',
          originalTitle: 'Dune Messiah',
          authors: ['Frank Herbert'],
          editions: [{ isbn: PAPERBACK, publisher: 'Debolsillo', publishedYear: 2019 }, {}],
        },
      ],
    });
    assert.ok(!text.includes(bookId), 'it shows no ids');
    assert.equal(headers.get('cache-control'), 'no-store');
    assert.equal(headers.get('x-robots-tag'), 'noindex, nofollow');
    assert.equal(headers.get('referrer-policy'), 'no-referrer');
    assert.deepEqual((await call('GET', 'collection/wish-list-share', reader)).body, { token });
  });

  test('stops working with a new link, which works instead', async () => {
    const old = await share(reader);
    const renewed = await share(reader);

    assert.notEqual(old, renewed);
    assert.equal((await open(old)).status, 404);
    assert.equal((await open(renewed)).status, 200);
  });

  test('stops working at once when it is no longer shared', async () => {
    const token = await share(reader);

    assert.equal((await call('DELETE', 'collection/wish-list-share', reader)).status, 204);
    assert.equal((await call('DELETE', 'collection/wish-list-share', reader)).status, 204);

    assert.equal((await open(token)).status, 404);
    assert.deepEqual((await call('GET', 'collection/wish-list-share', reader)).body, {});
  });

  test('is not found from links that were never given', async () => {
    for (const token of ['nope', 'A'.repeat(22), '%2E%2E', 'a'.repeat(100)]) {
      assert.equal((await open(token)).status, 404, token);
    }
    assert.equal((await open('a'.repeat(101))).status, 400);
  });

  test('is shown only so many times a minute to the same place', async () => {
    const token = await share(stranger);

    for (let count = 0; count < SHARED_WISH_LIST_LIMIT.max; count++) {
      assert.equal((await open(token, '10.9.9.9')).status, 200);
    }

    const refused = await open(token, '10.9.9.9');
    assert.equal(refused.status, 429);
    assert.equal(
      refused.headers.get('retry-after'),
      String(SHARED_WISH_LIST_LIMIT.windowInSeconds),
    );
    assert.equal((await open(token, '10.9.9.10')).status, 200);
  });
});
