import { ValueObject } from '@owned/domain-driven-design-domain';

import { InvalidInvitationCodeException } from '../exceptions/invalid-invitation-code.exception';

export const INVITATION_CODE_BYTES = 24;
const SHAPE = /^[A-Za-z0-9_-]{32}$/;

export class InvitationCode extends ValueObject<{ value: string }> {
  static fromString(text: string): InvitationCode {
    const value = text.trim();

    if (!SHAPE.test(value)) {
      throw new InvalidInvitationCodeException();
    }

    return new InvitationCode({ value });
  }

  get value(): string {
    return this.props.value;
  }

  toPrimitives(): string {
    return '[hidden]';
  }

  toString(): string {
    return this.props.value;
  }
}
