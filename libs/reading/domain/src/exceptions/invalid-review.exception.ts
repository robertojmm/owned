import { DomainException } from '@owned/domain-driven-design-domain';

export class InvalidReviewException extends DomainException {
  constructor(reason: string) {
    super(`Invalid review: ${reason}`);
  }
}
