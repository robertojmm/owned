import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { getAuthErrorReason } from './auth-error';

describe('getAuthErrorReason', () => {
  test('explains the errors the user can fix', () => {
    assert.equal(
      getAuthErrorReason({ code: 'USERNAME_IS_ALREADY_TAKEN', status: 400 }),
      'usernameTaken',
    );
    assert.equal(
      getAuthErrorReason({ code: 'INVALID_USERNAME_OR_PASSWORD', status: 401 }),
      'wrongCredentials',
    );
    assert.equal(getAuthErrorReason({ code: 'TOO_MANY_SIGN_UPS', status: 429 }), 'tooManySignUps');
  });

  test('asks to wait when Better Auth limits the requests', () => {
    assert.equal(getAuthErrorReason({ status: 429 }), 'tooManyAttempts');
  });

  test('falls back to a generic error', () => {
    assert.equal(getAuthErrorReason({ code: 'SOMETHING_NEW', status: 500 }), 'unexpected');
    assert.equal(getAuthErrorReason({ status: 0 }), 'unexpected');
  });
});
