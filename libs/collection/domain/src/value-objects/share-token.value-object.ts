import { invariant, ValueObject } from '@owned/domain-driven-design-domain';

export const SHARE_TOKEN_LENGTH = 22;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const PATTERN = /^[A-Za-z0-9_-]{22}$/;

export class ShareToken extends ValueObject<{ value: string }> {
  protected constructor(props: { value: string }) {
    super(props);
  }

  static fromRandomBytes(bytes: Uint8Array): ShareToken {
    invariant(
      'A share token needs one random byte for each letter',
      bytes.length === SHARE_TOKEN_LENGTH,
    );

    return new ShareToken({
      value: Array.from(bytes, byte => ALPHABET[byte % ALPHABET.length]).join(''),
    });
  }

  static isValid(value: string): boolean {
    return PATTERN.test(value);
  }

  static fromString(value: string): ShareToken {
    invariant(`Invalid share token: '${value}'`, ShareToken.isValid(value));

    return new ShareToken({ value });
  }

  isEqualTo(other: ShareToken): boolean {
    return this.props.value === other.props.value;
  }

  toPrimitives(): string {
    return this.props.value;
  }
}
