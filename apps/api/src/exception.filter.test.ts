import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { Logger } from '@nestjs/common';

import type { UnknownAny } from '@owned/custom-types';
import {
  ApplicationException,
  ConflictException,
  NotFoundException,
  UnavailableException,
} from '@owned/domain-driven-design-application';
import { DomainException, InvariantViolationException } from '@owned/domain-driven-design-domain';

import { ExceptionFilter } from './exception.filter.js';

class IllegalThing extends DomainException {}

function handle(exception: DomainException | ApplicationException) {
  let body: UnknownAny;
  const response = {
    status: () => response,
    json: (value: unknown) => {
      body = value;
    },
  };

  new ExceptionFilter().catch(exception, {
    switchToHttp: () => ({ getResponse: () => response }),
  } as UnknownAny);

  return body;
}

describe('ExceptionFilter', () => {
  Logger.overrideLogger(false);

  test('explains errors that are up to the client', () => {
    assert.deepEqual(handle(new NotFoundException('Book', '1')), {
      statusCode: 404,
      error: 'NotFoundException',
      message: `Book not found: '1'`,
    });
    assert.equal(handle(new ConflictException('x')).statusCode, 409);
    assert.equal(handle(new UnavailableException('x')).statusCode, 503);
    assert.deepEqual(handle(new IllegalThing('not allowed')), {
      statusCode: 422,
      error: 'IllegalThing',
      message: 'not allowed',
    });
  });

  test('gives no details about errors of ours', () => {
    for (const exception of [
      new InvariantViolationException('secret'),
      new ApplicationException('secret'),
    ]) {
      assert.deepEqual(handle(exception), { statusCode: 500, message: 'Internal server error' });
    }
  });
});
