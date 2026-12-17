import assert from 'node:assert/strict';
import { test } from 'node:test';

import { toBookRequest } from './to-book-request';

const label = { title: 'Duna', coverUrl: 'https://covers.example/1.jpg' };

test('names the book only when its edition is unknown', () => {
  assert.deepEqual(toBookRequest({ bookId: 'dune', label }), { bookId: 'dune', label });
  assert.deepEqual(toBookRequest({ bookId: 'dune', isbn: '1', label }), {
    bookId: 'dune',
    isbn: '1',
  });
});

test('leaves out of the name what the API would reject', () => {
  const coverUrl = 'http://covers.example/1.jpg';

  assert.deepEqual(toBookRequest({ bookId: 'dune', label: { title: 'x'.repeat(600), coverUrl } }), {
    bookId: 'dune',
    label: { title: 'x'.repeat(500), coverUrl: undefined },
  });
});
