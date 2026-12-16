import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { Entity } from './entity';
import { ValueObject } from './value-object';

class Id extends ValueObject<{ value: string }> {
  isEqualTo(other: Id) {
    return this.props.value === other.props.value;
  }

  toPrimitives() {
    return this.props.value;
  }
}

class Reader extends Entity<Id> {}
class Publisher extends Entity<Id> {}
class Seat extends Entity<number> {}

describe('Entity', () => {
  test('is compared by the value of its id', () => {
    const reader = new Reader(new Id({ value: 'a' }));

    assert.ok(reader.isEqualTo(new Reader(new Id({ value: 'a' }))));
    assert.ok(!reader.isEqualTo(new Reader(new Id({ value: 'b' }))));
  });

  test('supports primitive ids', () => {
    assert.ok(new Seat(1).isEqualTo(new Seat(1)));
    assert.ok(!new Seat(1).isEqualTo(new Seat(2)));
  });

  test('differs from another type sharing the id', () => {
    assert.ok(!new Reader(new Id({ value: 'a' })).isEqualTo(new Publisher(new Id({ value: 'a' }))));
  });
});
