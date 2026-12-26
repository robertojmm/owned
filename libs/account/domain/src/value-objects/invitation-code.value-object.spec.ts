import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { InvalidInvitationCodeException } from '../exceptions/invalid-invitation-code.exception';
import { InvitationCode } from './invitation-code.value-object';

const CODE = 'Qx-JYpD0uXNxHQ0RNkmdwXa_7c2LbV9e';

describe('InvitationCode', () => {
  test('is read from the 32 characters of its link', () => {
    assert.equal(InvitationCode.fromString(` ${CODE} `).value, CODE);
  });

  test('turns down anything else', () => {
    for (const text of ['', CODE.slice(1), `${CODE}x`, `${CODE.slice(1)}=`, `${CODE.slice(1)}/`]) {
      assert.throws(() => InvitationCode.fromString(text), InvalidInvitationCodeException);
    }
  });

  test('does not show itself when it is turned into data', () => {
    assert.equal(InvitationCode.fromString(CODE).toPrimitives(), '[hidden]');
  });
});
