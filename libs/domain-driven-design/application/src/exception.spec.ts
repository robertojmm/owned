import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { ApplicationException, NotFoundException } from './exception';

describe('ApplicationException', () => {
  test('is named after its concrete class', () => {
    assert.equal(new ApplicationException('x').name, 'ApplicationException');
    assert.equal(new NotFoundException('Book', '1').name, 'NotFoundException');
  });

  test('keeps the original cause', () => {
    const cause = new Error('root');

    assert.equal(new ApplicationException('x', { cause }).cause, cause);
  });
});

describe('NotFoundException', () => {
  test('tells what was not found', () => {
    const exception = new NotFoundException('Book', '1');

    assert.ok(exception instanceof ApplicationException);
    assert.equal(exception.message, `Book not found: '1'`);
  });
});
