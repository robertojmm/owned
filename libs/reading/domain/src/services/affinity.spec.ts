import assert from 'node:assert/strict';
import { test } from 'node:test';

import { affinityBetween } from './affinity';

const rated = (book: string, theirs: number, mine: number) => ({ book, theirs, mine });

test('says nothing with fewer than three books in common', () => {
  assert.equal(affinityBetween([]), undefined);
  assert.equal(affinityBetween([rated('a', 5, 5), rated('b', 4, 4)]), undefined);
});

test('goes from complete agreement to opposite tastes', () => {
  const same = [rated('a', 5, 5), rated('b', 3, 3), rated('c', 1, 1)];
  const opposite = [rated('a', 5, 1), rated('b', 1, 5), rated('c', 5, 1)];

  assert.equal(affinityBetween(same)?.percent, 100);
  assert.equal(affinityBetween(opposite)?.percent, 0);
  assert.equal(
    affinityBetween([rated('a', 5, 4), rated('b', 3, 3), rated('c', 2, 4)])?.percent,
    75,
  );
});

test('tells the books both rated the same, and those furthest apart first', () => {
  const affinity = affinityBetween([
    rated('a', 5, 5),
    rated('b', 4, 2),
    rated('c', 1, 5),
    rated('d', 3, 4),
    rated('e', 2, 2),
  ]);

  assert.equal(affinity?.commonCount, 5);
  assert.deepEqual(
    affinity?.agreed.map(({ book }) => book),
    ['a', 'e'],
  );
  assert.deepEqual(
    affinity?.disagreed.map(({ book }) => book),
    ['c', 'b'],
  );
});
