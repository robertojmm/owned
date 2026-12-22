import { DomainException } from '@owned/domain-driven-design-domain';

export class ConfirmationMismatchException extends DomainException {
  constructor() {
    super('The name typed is not the name of the reader');
  }
}
