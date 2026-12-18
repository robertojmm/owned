import assert from 'node:assert/strict';
import { test } from 'node:test';

import { coverColor } from './cover-color';

test('gives a book the same colour every time', () => {
  assert.equal(coverColor('Dune'), coverColor('Dune'));
  assert.match(coverColor('Dune'), /^#[0-9a-f]{6}$/);
});

test('gives different books different colours', () => {
  const titles = ['Dune', 'It', 'Rayuela', 'Fundación', '1984', 'Berserk 10', 'Hijos de Dune'];

  assert.ok(new Set(titles.map(coverColor)).size > 3);
});

test('works without a title', () => {
  assert.match(coverColor(''), /^#[0-9a-f]{6}$/);
});
