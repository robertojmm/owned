import { DomainException } from '@owned/domain-driven-design-domain';

export class AlreadyReadingException extends DomainException {
  constructor() {
    super('The book is already being read');
  }
}
