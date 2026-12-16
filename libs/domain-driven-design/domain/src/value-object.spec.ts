import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { InvariantViolationException } from './exception';
import { ValueObject } from './value-object';

class Point extends ValueObject<{ x: number; y: number }> {
  toPrimitives() {
    return { x: this.props.x, y: this.props.y };
  }
}

describe('ValueObject', () => {
  test('is isolated from later changes to its source props', () => {
    const props = { x: 1, y: 2 };
    const point = new Point(props);

    props.x = 99;

    assert.deepEqual(point.toPrimitives(), { x: 1, y: 2 });
    assert.ok(Object.isFrozen(point));
  });

  test('serializes as its primitives', () => {
    assert.equal(JSON.stringify({ at: new Point({ x: 1, y: 2 }) }), '{"at":{"x":1,"y":2}}');
  });

  test('rejects props that are not an object', () => {
    for (const props of [null, undefined, 1, []]) {
      assert.throws(() => new Point(props as never), InvariantViolationException);
    }
  });
});
