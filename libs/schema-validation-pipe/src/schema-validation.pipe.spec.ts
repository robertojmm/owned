import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { BadRequestException } from '@nestjs/common';

import { Schema } from '@owned/schema';

import { SchemaValidationPipe } from './schema-validation.pipe';

const pipe = new SchemaValidationPipe(
  Schema.create(Type => Type.Object({ amount: Type.Optional(Type.Integer()) })),
);

describe('SchemaValidationPipe', () => {
  test('lets valid values through', () => {
    assert.deepEqual(pipe.transform({ amount: 1 }), { amount: 1 });
  });

  test('treats a missing value as an empty object', () => {
    assert.deepEqual(pipe.transform(undefined), {});
  });

  test('rejects invalid values telling what is wrong', () => {
    assert.throws(
      () => pipe.transform({ amount: 'x' }),
      (error: unknown) =>
        error instanceof BadRequestException &&
        JSON.stringify(error.getResponse()).includes('/amount: Expected integer'),
    );
  });
});
