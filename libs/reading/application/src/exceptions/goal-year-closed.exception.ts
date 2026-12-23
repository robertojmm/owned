import { DomainException } from '@owned/domain-driven-design-domain';

export class GoalYearClosedException extends DomainException {
  constructor(year: number) {
    super(`A reading goal cannot be set for ${year}`);
  }
}
