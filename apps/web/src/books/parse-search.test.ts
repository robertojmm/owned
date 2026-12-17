import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { parseSearch } from './parse-search';

describe('parseSearch', () => {
  for (const text of ['9788466345347', ' 978-84-663-4534-7 ', '84-663-4534-5']) {
    test(`takes '${text}' for an ISBN`, () => {
      assert.deepEqual(parseSearch(text), { type: 'isbn', isbn: '9788466345347' });
    });
  }

  for (const text of ['9788466345348', '978846634534', '8412345678905', '84-663-4534-X']) {
    test(`takes '${text}' for a wrong ISBN`, () => {
      assert.deepEqual(parseSearch(text), { type: 'wrongIsbn' });
    });
  }

  for (const text of ['It', '1984', '22-11-63', '11/22/63', 'Vagabond 01', 'X']) {
    test(`does not take '${text}' for an ISBN`, () => {
      assert.deepEqual(
        parseSearch(text),
        text.length < 2 ? { type: 'tooShort' } : { type: 'text', text },
      );
    });
  }

  test('leaves out the spaces around', () => {
    assert.deepEqual(parseSearch('  el mesías de dune '), {
      type: 'text',
      text: 'el mesías de dune',
    });
    assert.deepEqual(parseSearch('   '), { type: 'tooShort' });
  });
});
