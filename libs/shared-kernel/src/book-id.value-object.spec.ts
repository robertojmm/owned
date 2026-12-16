import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { InvariantViolationException, Uuid } from '@owned/domain-driven-design-domain';

import { BookId } from './book-id.value-object';

describe('BookId', () => {
  test('can be rebuilt from its string', () => {
    const id = BookId.generate();

    assert.ok(BookId.fromString(id.toPrimitives()).isEqualTo(id));
  });

  test('differs from any other uuid with the same value', () => {
    const id = BookId.generate();

    assert.ok(!id.isEqualTo(Uuid.fromString(id.toPrimitives())));
  });

  test('rejects malformed values', () => {
    assert.throws(() => BookId.fromString('not-a-uuid'), InvariantViolationException);
  });
});
