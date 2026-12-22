import { ValueObject } from '@owned/domain-driven-design-domain';

import { InvalidPasswordException } from '../exceptions/invalid-password.exception';

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;

export class NewPassword extends ValueObject<{ value: string }> {
  static create(value: string): NewPassword {
    if (value.length < MIN_PASSWORD_LENGTH || value.length > MAX_PASSWORD_LENGTH) {
      throw new InvalidPasswordException();
    }

    return new NewPassword({ value });
  }

  get value(): string {
    return this.props.value;
  }

  toPrimitives(): string {
    return '[hidden]';
  }
}
