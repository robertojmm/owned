import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { InvariantViolationException } from './exception';
import { Uuid } from './uuid.value-object';

describe('Uuid', () => {
  test('generates unique values', () => {
    assert.ok(!Uuid.generate().isEqualTo(Uuid.generate()));
  });

  test('can be rebuilt from its string', () => {
    const uuid = Uuid.generate();

    assert.ok(Uuid.fromString(uuid.toPrimitives()).isEqualTo(uuid));
  });

  test('ignores casing', () => {
    const uuid = Uuid.generate();

    assert.ok(Uuid.fromString(uuid.toPrimitives().toUpperCase()).isEqualTo(uuid));
  });

  test('rejects malformed values', () => {
    assert.throws(() => Uuid.fromString('not-a-uuid'), InvariantViolationException);
  });
});
