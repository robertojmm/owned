import { DomainException } from '@owned/domain-driven-design-domain';

export class InvalidIsbnException extends DomainException {
  constructor(value: string) {
    super(`Invalid ISBN: '${value}'`);
  }
}
