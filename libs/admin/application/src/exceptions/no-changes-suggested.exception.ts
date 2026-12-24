import { DomainException } from '@owned/domain-driven-design-domain';

export class NoChangesSuggestedException extends DomainException {
  constructor() {
    super('The suggestion changes nothing');
  }
}
