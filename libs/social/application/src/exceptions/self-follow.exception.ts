import { DomainException } from '@owned/domain-driven-design-domain';

export class SelfFollowException extends DomainException {
  constructor() {
    super('A reader cannot follow themselves');
  }
}
