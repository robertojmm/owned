import { DomainException } from '@owned/domain-driven-design-domain';

export class InvalidUsernameException extends DomainException {
  constructor() {
    super('Invalid username: use 3 to 20 letters, digits or underscores');
  }
}
