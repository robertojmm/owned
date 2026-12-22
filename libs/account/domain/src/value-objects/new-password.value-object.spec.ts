import assert from 'node:assert/strict';
import { test } from 'node:test';

import { InvalidPasswordException } from '../exceptions/invalid-password.exception';
import { NewPassword } from './new-password.value-object';

test('a new password has between 8 and 128 characters', () => {
  assert.equal(NewPassword.create('12345678').value, '12345678');
  assert.equal(NewPassword.create('a'.repeat(128)).value.length, 128);
  assert.throws(() => NewPassword.create('1234567'), InvalidPasswordException);
  assert.throws(() => NewPassword.create('a'.repeat(129)), InvalidPasswordException);
});

test('a new password never shows when written out', () => {
  assert.equal(
    JSON.stringify({ password: NewPassword.create('secret-words') }),
    '{"password":"[hidden]"}',
  );
});
