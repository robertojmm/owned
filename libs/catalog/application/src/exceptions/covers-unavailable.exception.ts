import { UnavailableException } from '@owned/domain-driven-design-application';

export class CoversUnavailableException extends UnavailableException {
  constructor(cause: unknown) {
    super('Covers unavailable', { cause });
  }
}
