import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { InvariantViolationException, Uuid } from '@owned/domain-driven-design-domain';

import { UserId } from './user-id.value-object';

describe('UserId', () => {
  test('can be rebuilt from its string', () => {
    const id = UserId.generate();

    assert.ok(UserId.fromString(id.toPrimitives()).isEqualTo(id));
  });

  test('differs from any other uuid with the same value', () => {
    const id = UserId.generate();

    assert.ok(!id.isEqualTo(Uuid.fromString(id.toPrimitives())));
  });

  test('rejects malformed values', () => {
    assert.throws(() => UserId.fromString('not-a-uuid'), InvariantViolationException);
  });
});
