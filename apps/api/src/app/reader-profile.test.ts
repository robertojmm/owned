import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, test } from 'node:test';
import type { NestApplication } from '@nestjs/core';

import type { UnknownAny } from '@owned/custom-types';
import {
  PUBLIC_PROFILE_LIMIT,
  PublicProfileResponseSchema,
  ReaderProfileResponseSchema,
} from '@owned/reading-infrastructure';

import { signUp, startTestApp } from './test-support/test-app.js';

const PAPERBACK = '9788466356961';
const HARDCOVER = '9788497596671';

describe('Reader profiles API', () => {
  let app: NestApplication;
  let url: string;
  let reader: string;
  let stranger: string;
  let lastIp = 0;

  async function call(
    method: string,
    path: string,
    cookie: string,
    { body, ip = `10.2.0.${++lastIp}` }: { body?: object; ip?: string } = {},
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
      body: (text ? JSON.parse(text) : null) as UnknownAny,
    };
  }

  async function expectOk(method: string, path: string, cookie: string, body?: object) {
    const answer = await call(method, path, cookie, { body });
    assert.ok(answer.status < 300, `${method} ${path}: ${JSON.stringify(answer.body)}`);

    return answer.body;
  }

  const profileOf = (cookie: string) => expectOk('GET', 'reading/profile', cookie);

  const change = (cookie: string, body: object) => call('PUT', 'reading/profile', cookie, { body });

  before(async () => {
    const started = await startTestApp();
    ({ app, url } = started);

    started.metadataProvider.editions.set(PAPERBACK, {
      book: {
        source: { provider: 'open-library', bookId: 'OL893461W' },
        title: 'Dune Messiah',
        authors: ['Frank Herbert'],
      },
      edition: { title: 'El mesías de Dune', coverUrl: 'https://covers.example/messiah.jpg' },
    });
    started.metadataProvider.editions.set(HARDCOVER, {
      book: {
        source: { provider: 'open-library', bookId: 'OL893415W' },
        title: 'Dune',
        authors: ['Frank Herbert'],
      },
      edition: { title: 'Dune' },
    });
    reader = await signUp(url, 'AnaReads');
    stranger = await signUp(url, 'stranger');

    const messiah = (await expectOk('GET', `catalog/editions/${PAPERBACK}`, reader)).book.id;
    const dune = (await expectOk('GET', `catalog/editions/${HARDCOVER}`, reader)).book.id;
    const secret = (
      await expectOk('POST', 'catalog/books', reader, {
        title: 'My diary',
        authors: ['Ana'],
      })
    ).id;

    for (const [bookId, isbn] of [
      [messiah, PAPERBACK],
      [dune, HARDCOVER],
      [secret, undefined],
    ]) {
      await expectOk('POST', 'collection/owned-books', reader, { bookId, isbn });
    }
    await expectOk('POST', 'collection/wanted-books', reader, { isbn: '9780441013593' });
    await expectOk('PUT', `reading/books/${dune}/readings/${randomUUID()}`, reader, {
      isFinished: true,
      finishedOn: '2025-05-01',
    });
    await expectOk('PUT', `reading/books/${dune}/rating`, reader, { rating: 4 });
    await expectOk('PUT', `reading/books/${messiah}/readings/${randomUUID()}`, reader, {
      isFinished: true,
      finishedOn: '2025-02-01',
    });
    await expectOk('PUT', `reading/books/${messiah}/readings/${randomUUID()}`, reader, {
      isFinished: false,
    });
    await expectOk('PUT', `reading/books/${secret}/readings/${randomUUID()}`, reader, {
      isFinished: true,
    });
  });

  after(() => app?.close());

  test('is only for signed-in users', async () => {
    for (const [method, path] of [
      ['GET', 'reading/profile'],
      ['PUT', 'reading/profile'],
      ['GET', 'readers/anareads'],
    ]) {
      assert.equal((await call(method, path, '')).status, 401, `${method} ${path}`);
    }
  });

  test('every reader starts with a private profile and an avatar of their own', async () => {
    const own = ReaderProfileResponseSchema.validate(await profileOf(reader));
    const other = ReaderProfileResponseSchema.validate(await profileOf(stranger));

    assert.equal(own.isPublic, false);
    assert.deepEqual(await profileOf(reader), own);
    assert.notDeepEqual(own.avatar, other.avatar);
  });

  test('a private profile is only seen by its owner', async () => {
    assert.equal((await call('GET', 'readers/anareads', stranger)).status, 404);

    const own = await call('GET', 'readers/AnaReads', reader);
    assert.equal(own.status, 200, JSON.stringify(own.body));
    assert.equal(own.body.isOwn, true);
    assert.equal(own.body.isPublic, false);
  });

  test('a public profile tells what its reader has read, and leaves the rest out', async () => {
    const avatar = { style: 'lorelei', seed: 'k3x9' };
    const changed = await change(reader, { avatar, isPublic: true });
    assert.equal(changed.status, 200, JSON.stringify(changed.body));
    assert.deepEqual(changed.body, { avatar, isPublic: true });

    const { status, headers, body } = await call('GET', 'readers/anareads', stranger);
    assert.equal(status, 200, JSON.stringify(body));
    assert.equal(headers.get('x-robots-tag'), 'noindex, nofollow');
    assert.equal(headers.get('cache-control'), 'no-store');

    const profile = PublicProfileResponseSchema.validate(body);
    assert.equal(profile.username, 'anareads');
    assert.equal(profile.name, 'AnaReads');
    assert.deepEqual(profile.avatar, avatar);
    assert.equal(profile.isOwn, false);
    assert.equal(profile.ownedCount, 3);
    assert.equal(profile.readCount, 3);
    assert.deepEqual(
      profile.reading.map(({ title }) => title),
      ['Dune Messiah'],
    );
    assert.deepEqual(
      profile.read.map(({ title, rating, coverUrl }) => ({ title, rating, coverUrl })),
      [
        { title: 'Dune', rating: 4, coverUrl: undefined },
        {
          title: 'Dune Messiah',
          rating: undefined,
          coverUrl: 'https://covers.example/messiah.jpg',
        },
      ],
    );
    assert.doesNotMatch(JSON.stringify(body), /diary|2025|9780441013593/);
  });

  test('hiding the profile again makes it look like nobody', async () => {
    const { avatar } = await profileOf(reader);
    await change(reader, { avatar, isPublic: false });

    const hidden = await call('GET', 'readers/anareads', stranger);
    const nobody = await call('GET', 'readers/nobody', stranger);

    assert.equal(hidden.status, 404);
    assert.equal(nobody.status, 404);
    assert.deepEqual(Object.keys(hidden.body), Object.keys(nobody.body));
    assert.equal(hidden.body.error, nobody.body.error);
  });

  test('refuses avatars it could not draw', async () => {
    for (const avatar of [
      { style: 'bottts', seed: 'abc' },
      { style: 'lorelei', seed: '<script>' },
      { style: 'lorelei', seed: '' },
    ]) {
      assert.equal((await change(reader, { avatar, isPublic: true })).status, 400);
    }
    assert.equal((await change(reader, { isPublic: true })).status, 400);
  });

  test('stops answering whoever asks for too many profiles', async () => {
    const ip = '10.2.255.1';
    let last = 0;

    for (let index = 0; index <= PUBLIC_PROFILE_LIMIT.max; index++) {
      last = (await call('GET', 'readers/nobody', stranger, { ip })).status;
    }

    assert.equal(last, 429);
  });
});
