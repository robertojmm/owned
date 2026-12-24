import { DomainException } from '@owned/domain-driven-design-domain';

export class DemoNotReviewerException extends DomainException {
  constructor() {
    super('A demo account cannot be a reviewer');
  }
}
