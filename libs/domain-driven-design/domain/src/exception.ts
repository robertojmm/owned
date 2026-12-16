import type { Nullish } from '@owned/custom-types';

export class DomainException extends Error {
  constructor(message: string, options?: Nullish<ErrorOptions>) {
    super(message, options);

    this.name = new.target.name;
  }
}

export class InvariantViolationException extends DomainException {}
