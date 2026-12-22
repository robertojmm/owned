import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';

import { linkOf, shareLink } from './share-link';

const URL = 'https://owned.example/w/abc';
const shared: object[] = [];
const copied: string[] = [];
let isTouch = false;
let shareFails: Error | undefined;
let clipboardFails = false;

beforeEach(() => {
  shared.length = 0;
  copied.length = 0;
  isTouch = false;
  shareFails = undefined;
  clipboardFails = false;
  Object.assign(globalThis, {
    window: { matchMedia: () => ({ matches: isTouch }), location: { origin: 'https://o.example' } },
  });
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      share: async (data: object) => {
        if (shareFails) {
          throw shareFails;
        }
        shared.push(data);
      },
      clipboard: {
        writeText: async (text: string) => {
          if (clipboardFails) {
            throw new Error('denied');
          }
          copied.push(text);
        },
      },
    },
  });
});

afterEach(() => {
  Reflect.deleteProperty(globalThis, 'window');
});

test('makes the link of a list on this same site', () => {
  assert.equal(linkOf('abc'), 'https://o.example/w/abc');
  assert.equal(linkOf('abc', 'http://localhost:5173'), 'http://localhost:5173/w/abc');
});

test('copies the link on a computer, where sharing is out of the way', async () => {
  assert.equal(await shareLink(URL, 'List'), 'copied');
  assert.deepEqual(copied, [URL]);
  assert.deepEqual(shared, []);
});

test('shares the link on a phone', async () => {
  isTouch = true;

  assert.equal(await shareLink(URL, 'List'), 'shared');
  assert.deepEqual(shared, [{ title: 'List', url: URL }]);
  assert.deepEqual(copied, []);
});

test('does nothing else when the reader closes the share sheet', async () => {
  isTouch = true;
  shareFails = new DOMException('closed', 'AbortError');

  assert.equal(await shareLink(URL, 'List'), 'cancelled');
  assert.deepEqual(copied, []);
});

test('copies the link when the phone cannot share it', async () => {
  isTouch = true;
  shareFails = new DOMException('not allowed', 'NotAllowedError');

  assert.equal(await shareLink(URL, 'List'), 'copied');
  assert.deepEqual(copied, [URL]);
});

test('tells when the link could not be copied either', async () => {
  clipboardFails = true;

  assert.equal(await shareLink(URL, 'List'), 'failed');
});
