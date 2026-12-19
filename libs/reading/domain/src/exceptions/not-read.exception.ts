import { DomainException } from '@owned/domain-driven-design-domain';

export class NotReadException extends DomainException {
  constructor() {
    super('Only a book already read can be rated');
  }
}
