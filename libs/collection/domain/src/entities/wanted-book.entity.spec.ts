import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  anotherBook,
  dune,
  duneIllustrated,
  dunePaperback,
  unidentifiedPaperback,
  want,
} from '../test-support/books';

describe('WantedBook', () => {
  test('for a book is satisfied by any of its editions, even an unknown one', () => {
    const wanted = want(dune);

    assert.ok(!wanted.isSpecificEdition);
    assert.ok(wanted.isSatisfiedBy(dunePaperback));
    assert.ok(wanted.isSatisfiedBy(duneIllustrated));
    assert.ok(wanted.isSatisfiedBy(dune));
    assert.ok(!wanted.isSatisfiedBy(anotherBook));
  });

  test('for an edition is satisfied by that edition only', () => {
    const wanted = want(duneIllustrated);

    assert.ok(wanted.isSpecificEdition);
    assert.ok(wanted.isSatisfiedBy(duneIllustrated));
    assert.ok(!wanted.isSatisfiedBy(dunePaperback));
    assert.ok(!wanted.isSatisfiedBy(dune));
    assert.ok(!wanted.isSatisfiedBy(anotherBook));
  });

  test('is satisfied by a book not identified yet only through its edition', () => {
    assert.ok(want(dunePaperback).isSatisfiedBy(unidentifiedPaperback));
    assert.ok(!want(dune).isSatisfiedBy(unidentifiedPaperback));
  });
});
