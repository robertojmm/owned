import { DomainException } from '@owned/domain-driven-design-domain';

export class InvalidCorrectionException extends DomainException {
  constructor() {
    super('A book needs a title and at least one author, and an edition a title');
  }
}
