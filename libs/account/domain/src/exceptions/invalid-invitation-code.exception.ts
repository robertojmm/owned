import { DomainException } from '@owned/domain-driven-design-domain';

export class InvalidInvitationCodeException extends DomainException {
  constructor() {
    super('Invalid invitation code');
  }
}
