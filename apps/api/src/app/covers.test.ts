import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import type { NestApplication } from '@nestjs/core';

import { COVER_LIMIT } from '@owned/catalog-infrastructure';

import type { FakeCoverImages } from './test-support/fake-cover-images.js';
import { startTestApp } from './test-support/test-app.js';

const JPEG = new Uint8Array([255, 216, 255, 224, 0, 16]);

describe('Covers API', () => {
  let app: NestApplication;
  let url: string;
  let coverImages: FakeCoverImages;
  let lastIp = 0;

  const cover = (coverId: string, ip = `10.3.${Math.floor(++lastIp / 250)}.${lastIp % 250}`) =>
    fetch(`${url}/api/v1/covers/${coverId}`, { headers: { 'x-real-ip': ip } });

  before(async () => {
    ({ app, url, coverImages } = await startTestApp());
    coverImages.images.set(8231994, { contentType: 'image/jpeg', bytes: JPEG });
  });

  beforeEach(() => {
    coverImages.isDown = false;
    coverImages.asked.length = 0;
  });

  after(() => app?.close());

  test('gives the cover to anyone, to be kept for a year', async () => {
    const response = await cover('8231994');

    assert.equal(response.status, 200, await response.clone().text());
    assert.equal(response.headers.get('content-type'), 'image/jpeg');
    assert.equal(response.headers.get('cache-control'), 'public, max-age=31536000, immutable');
    assert.equal(response.headers.get('cdn-cache-control'), 'public, max-age=31536000, immutable');
    assert.deepEqual(new Uint8Array(await response.arrayBuffer()), JPEG);
  });

  test('a missing cover is remembered for a day', async () => {
    const response = await cover('1234');

    assert.equal(response.status, 404);
    assert.equal(response.headers.get('cache-control'), 'public, max-age=86400');
  });

  test('only asks Open Library for cover numbers', async () => {
    for (const coverId of [
      '0',
      'abc',
      '12.5',
      '1234567890123',
      '%2e%2e',
      'https%3A%2F%2Fexample.com',
    ]) {
      assert.equal((await cover(coverId)).status, 404, coverId);
    }
    assert.deepEqual(coverImages.asked, []);
  });

  test('nothing is kept while Open Library is down', async () => {
    coverImages.isDown = true;
    const response = await cover('8231994');

    assert.equal(response.status, 503);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  });

  test('stops answering whoever asks for too many covers', async () => {
    let last = 0;

    for (let index = 0; index <= COVER_LIMIT.max; index++) {
      last = (await cover('8231994', '10.3.255.1')).status;
    }

    assert.equal(last, 429);
  });
});
