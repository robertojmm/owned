import assert from 'node:assert/strict';
import { test } from 'node:test';

import { CoversUnavailableException } from '@owned/catalog-application';

import { OpenLibraryCoverImages } from './open-library-cover-images';

function coversAnswering(answer: () => Response | Promise<Response>) {
  const asked: string[] = [];
  const covers = new OpenLibraryCoverImages({
    fetch: async input => {
      asked.push(String(input));

      return answer();
    },
  });

  return { covers, asked };
}

test('asks Open Library for the medium cover, without a placeholder', async () => {
  const { covers, asked } = coversAnswering(
    () =>
      new Response(new Uint8Array([255, 216, 255]), { headers: { 'content-type': 'image/jpeg' } }),
  );

  assert.deepEqual(await covers.find(8231994), {
    contentType: 'image/jpeg',
    bytes: new Uint8Array([255, 216, 255]),
  });
  assert.deepEqual(asked, ['https://covers.openlibrary.org/b/id/8231994-M.jpg?default=false']);
});

test('a cover Open Library lacks is not there', async () => {
  const { covers } = coversAnswering(() => new Response('Not Found', { status: 404 }));

  assert.equal(await covers.find(1), undefined);
});

test('anything other than an image means Open Library is not working', async () => {
  for (const answer of [
    () => new Response('Busy', { status: 503 }),
    () => new Response('<html></html>', { headers: { 'content-type': 'text/html' } }),
    () => new Response(new Uint8Array(), { headers: { 'content-type': 'image/jpeg' } }),
    () => new Response(new Uint8Array(2_000_001), { headers: { 'content-type': 'image/jpeg' } }),
    () => Promise.reject(new TypeError('fetch failed')),
  ]) {
    await assert.rejects(coversAnswering(answer).covers.find(1), CoversUnavailableException);
  }
});
