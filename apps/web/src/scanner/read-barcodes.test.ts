import assert from 'node:assert/strict';
import { test } from 'node:test';

import { readBarcodes } from './read-barcodes';

const read = (...codes: string[]) => readBarcodes(codes.map(rawValue => ({ rawValue })));

test('finds the ISBN, even next to other barcodes', () => {
  const expected = { type: 'isbn', isbn: '9788466345347' };

  assert.deepEqual(read('9788466345347'), expected);
  assert.deepEqual(read('8412345678905', '9788466345347'), expected);
});

test('tells apart other barcodes from none', () => {
  assert.deepEqual(read('8412345678905'), { type: 'other' });
  assert.deepEqual(read('9771234567898'), { type: 'other' });
  assert.deepEqual(read(), { type: 'nothing' });
});
