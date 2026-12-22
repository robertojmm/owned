import { DomainException } from '@owned/domain-driven-design-domain';

export class InvalidRecoveryCodeException extends DomainException {
  constructor() {
    super('Invalid recovery code: it must have 16 letters and digits');
  }
}
