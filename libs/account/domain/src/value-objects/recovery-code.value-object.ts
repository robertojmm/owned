import { ValueObject } from '@owned/domain-driven-design-domain';

import { InvalidRecoveryCodeException } from '../exceptions/invalid-recovery-code.exception';

export const RECOVERY_CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const RECOVERY_CODE_BYTES = 10;
const LENGTH = 16;
const GROUP_LENGTH = 4;
const LOOK_ALIKES: Record<string, string> = { O: '0', I: '1', L: '1', U: 'V' };

export class RecoveryCode extends ValueObject<{ value: string }> {
  static fromString(text: string): RecoveryCode {
    const value = text
      .toUpperCase()
      .replace(/[\s-]/g, '')
      .replace(/[OILU]/g, letter => LOOK_ALIKES[letter] ?? letter);

    if (
      value.length !== LENGTH ||
      [...value].some(char => !RECOVERY_CODE_ALPHABET.includes(char))
    ) {
      throw new InvalidRecoveryCodeException();
    }

    return new RecoveryCode({ value });
  }

  static fromRandomBytes(bytes: Uint8Array): RecoveryCode {
    if (bytes.length !== RECOVERY_CODE_BYTES) {
      throw new RangeError(`A recovery code needs ${RECOVERY_CODE_BYTES} random bytes`);
    }

    let bits = 0n;
    for (const byte of bytes) {
      bits = (bits << 8n) | BigInt(byte);
    }

    let value = '';
    for (let index = LENGTH - 1; index >= 0; index--) {
      value += RECOVERY_CODE_ALPHABET[Number((bits >> BigInt(index * 5)) & 31n)];
    }

    return new RecoveryCode({ value });
  }

  get value(): string {
    return this.props.value;
  }

  toPrimitives(): string {
    return this.props.value;
  }

  toString(): string {
    return this.props.value.match(new RegExp(`.{${GROUP_LENGTH}}`, 'g'))?.join('-') ?? '';
  }
}
