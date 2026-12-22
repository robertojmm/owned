import assert from 'node:assert/strict';
import { test } from 'node:test';

import { servedCoverUrl } from './cover-url';
import { type CoverPreloading, preloadCovers } from './preload-covers';

test('covers of Open Library are asked to Owned?, and any other address is left alone', () => {
  assert.equal(
    servedCoverUrl('https://covers.openlibrary.org/b/id/8231994-M.jpg'),
    '/api/v1/covers/8231994',
  );
  assert.equal(servedCoverUrl('https://covers.openlibrary.org/b/id/12-L.jpg'), '/api/v1/covers/12');

  for (const url of [
    'https://covers.openlibrary.org/b/isbn/9788466356961-M.jpg',
    'https://covers.openlibrary.org/b/id/0-M.jpg',
    'https://covers.openlibrary.org/b/id/12-M.jpg?default=false',
    'http://covers.openlibrary.org/b/id/12-M.jpg',
    'https://example.com/cover.jpg',
  ]) {
    assert.equal(servedCoverUrl(url), url);
  }
  assert.equal(servedCoverUrl(undefined), undefined);
});

function preloading({ kept = [] as string[], isOnline = (): boolean => true, failing = '' } = {}) {
  const asked: string[] = [];
  const controller = new AbortController();
  const options: CoverPreloading = {
    cache: {
      match: async (url: RequestInfo | URL) =>
        kept.includes(String(url)) ? new Response('') : undefined,
    },
    fetch: async (url: string) => {
      asked.push(url);

      if (url === failing) {
        throw new TypeError('offline');
      }

      return new Response('', { status: url.endsWith('404') ? 404 : 200 });
    },
    isOnline,
    signal: controller.signal,
  };

  return { asked, controller, options };
}

test('loads each cover not kept yet, once', async () => {
  const { asked, options } = preloading({ kept: ['/c/2'] });

  const loaded = await preloadCovers(['/c/1', '/c/2', '/c/3', '/c/1', '/c/404'], options);

  assert.deepEqual([...asked].sort(), ['/c/1', '/c/3', '/c/404']);
  assert.equal(loaded, 2);
});

test('stops when the connection goes, or when it is no longer wanted', async () => {
  let isOnline = true;
  const offline = preloading({ isOnline: () => isOnline });
  const urls = Array.from({ length: 10 }, (_, index) => `/c/${index}`);
  offline.options.cache = {
    match: async () => {
      isOnline = offline.asked.length < 3;

      return undefined;
    },
  };

  await preloadCovers(urls, offline.options);
  assert.ok(offline.asked.length < urls.length);

  const stopped = preloading();
  stopped.controller.abort();
  await preloadCovers(urls, stopped.options);
  assert.deepEqual(stopped.asked, []);

  const failing = preloading({ failing: '/c/0' });
  await preloadCovers(urls, failing.options);
  assert.ok(failing.asked.length < urls.length);
});
