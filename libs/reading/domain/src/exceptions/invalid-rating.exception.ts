import { DomainException } from '@owned/domain-driven-design-domain';

export class InvalidRatingException extends DomainException {
  constructor(value: number) {
    super(`Invalid rating: '${value}'`);
  }
}
