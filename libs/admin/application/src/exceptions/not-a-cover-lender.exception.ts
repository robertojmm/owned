import { DomainException } from '@owned/domain-driven-design-domain';

export class NotACoverLenderException extends DomainException {
  constructor(isbn: string) {
    super(`The edition '${isbn}' has no cover to lend to this one`);
  }
}
