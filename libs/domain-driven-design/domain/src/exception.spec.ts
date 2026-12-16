import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { DomainException, InvariantViolationException } from './exception';
import { invariant } from './invariant';

class CustomException extends DomainException {}

describe('DomainException', () => {
  test('is named after its concrete class', () => {
    assert.equal(new DomainException('x').name, 'DomainException');
    assert.equal(new CustomException('x').name, 'CustomException');
  });

  test('keeps the original cause', () => {
    const cause = new Error('root');

    assert.equal(new DomainException('x', { cause }).cause, cause);
  });
});

describe('invariant', () => {
  test('does nothing when the condition holds', () => {
    assert.doesNotThrow(() => invariant('never', true));
  });

  test('throws a domain exception with the message otherwise', () => {
    assert.throws(
      () => invariant('must hold', false),
      (error: unknown) =>
        error instanceof InvariantViolationException &&
        error instanceof DomainException &&
        error.message === 'must hold',
    );
  });
});
