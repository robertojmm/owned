import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { describe, test } from 'node:test';

import { InvariantViolationException } from '@owned/domain-driven-design-domain';

import { SHARE_TOKEN_LENGTH, ShareToken } from './share-token.value-object';

const generate = () => ShareToken.fromRandomBytes(randomBytes(SHARE_TOKEN_LENGTH));

describe('ShareToken', () => {
  test('is different each time, and fits in a link', () => {
    const tokens = new Set(Array.from({ length: 1000 }, () => generate().toPrimitives()));

    assert.equal(tokens.size, 1000);
    for (const token of tokens) {
      assert.match(token, /^[A-Za-z0-9_-]{22}$/);
      assert.equal(encodeURIComponent(token), token);
    }
  });

  test('uses every letter of its alphabet', () => {
    const letters = new Set(Array.from({ length: 200 }, () => generate().toPrimitives()).join(''));

    assert.equal(letters.size, 64);
  });

  test('needs as many random bytes as letters', () => {
    for (const size of [0, SHARE_TOKEN_LENGTH - 1, SHARE_TOKEN_LENGTH + 1]) {
      assert.throws(
        () => ShareToken.fromRandomBytes(new Uint8Array(size)),
        InvariantViolationException,
      );
    }
  });

  test('is read back from its text', () => {
    const token = generate();

    assert.ok(ShareToken.fromString(token.toPrimitives()).isEqualTo(token));
  });

  test('refuses texts that no link could have made', () => {
    for (const text of ['', 'short', 'a'.repeat(23), `${'a'.repeat(21)}/`, `${'a'.repeat(21)}=`]) {
      assert.equal(ShareToken.isValid(text), false, text);
      assert.throws(() => ShareToken.fromString(text), InvariantViolationException);
    }
  });
});
