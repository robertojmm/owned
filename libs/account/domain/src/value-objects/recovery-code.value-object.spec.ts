import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { InvalidRecoveryCodeException } from '../exceptions/invalid-recovery-code.exception';
import { RECOVERY_CODE_ALPHABET, RecoveryCode } from './recovery-code.value-object';

describe('RecoveryCode', () => {
  test('is drawn from ten random bytes as sixteen characters in groups of four', () => {
    const code = RecoveryCode.fromRandomBytes(new Uint8Array(10).fill(255));

    assert.equal(code.toString(), 'ZZZZ-ZZZZ-ZZZZ-ZZZZ');
    assert.equal(
      RecoveryCode.fromRandomBytes(new Uint8Array(10)).toString(),
      '0000-0000-0000-0000',
    );
  });

  test('uses every bit of the bytes it is given', () => {
    const bytes = Uint8Array.from([0, 0, 0, 0, 0, 0, 0, 0, 0, 33]);

    assert.equal(RecoveryCode.fromRandomBytes(bytes).value, '0000000000000011');
  });

  test('refuses to be drawn from too few bytes', () => {
    assert.throws(() => RecoveryCode.fromRandomBytes(new Uint8Array(9)), RangeError);
  });

  test('is read back however it was typed', () => {
    const code = RecoveryCode.fromString('k7qm-2xrp 9vda-h4tn');

    assert.equal(code.toString(), 'K7QM-2XRP-9VDA-H4TN');
    assert.equal(RecoveryCode.fromString('K7QM2XRP9VDAH4TN').value, code.value);
  });

  test('takes the letters that look like digits for those digits', () => {
    assert.equal(RecoveryCode.fromString('OIL0-0000-0000-000U').value, '011000000000000V');
  });

  test('refuses codes of the wrong length or with other characters', () => {
    for (const text of ['', 'K7QM-2XRP-9VDA', 'K7QM-2XRP-9VDA-H4TN-0', 'K7QM-2XRP-9VDA-H4T!']) {
      assert.throws(() => RecoveryCode.fromString(text), InvalidRecoveryCodeException, text);
    }
  });

  test('has an alphabet of thirty-two characters without look-alikes', () => {
    assert.equal(new Set(RECOVERY_CODE_ALPHABET).size, 32);
    assert.doesNotMatch(RECOVERY_CODE_ALPHABET, /[ILOU]/);
  });
});
