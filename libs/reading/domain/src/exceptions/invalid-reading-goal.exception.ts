import { DomainException } from '@owned/domain-driven-design-domain';

export class InvalidReadingGoalException extends DomainException {
  constructor(target: number) {
    super(`Invalid reading goal: '${target}'`);
  }
}
