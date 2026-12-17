import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { InvariantViolationException } from '@owned/domain-driven-design-domain';

import {
  anotherBook,
  dune,
  duneIllustrated,
  dunePaperback,
  unidentifiedPaperback,
} from '../test-support/books';
import { BookReference } from './book-reference.value-object';

describe('BookReference', () => {
  test('needs a book id or an ISBN', () => {
    assert.throws(() => new BookReference({}), InvariantViolationException);
  });

  test('tells editions of the same book apart', () => {
    assert.ok(dunePaperback.isSameBookAs(duneIllustrated));
    assert.ok(!dunePaperback.isSameEditionAs(duneIllustrated));
  });

  test('is never the same edition when either one is unknown', () => {
    assert.ok(dune.isSameBookAs(dunePaperback));
    assert.ok(!dune.isSameEditionAs(dunePaperback));
    assert.ok(!dune.isSameEditionAs(dune));
  });

  test('matches by ISBN a book not identified yet', () => {
    assert.ok(unidentifiedPaperback.isSameEditionAs(dunePaperback));
    assert.ok(unidentifiedPaperback.isSameBookAs(dunePaperback));
    assert.ok(!unidentifiedPaperback.isSameBookAs(duneIllustrated));
  });

  test('differs from other books', () => {
    assert.ok(!dunePaperback.isSameBookAs(anotherBook));
  });
});
