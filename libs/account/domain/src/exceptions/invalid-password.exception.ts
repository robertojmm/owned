import { DomainException } from '@owned/domain-driven-design-domain';

export class InvalidPasswordException extends DomainException {
  constructor() {
    super('Invalid password: it must have between 8 and 128 characters');
  }
}
