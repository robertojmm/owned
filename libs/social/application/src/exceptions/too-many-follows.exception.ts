import { DomainException } from '@owned/domain-driven-design-domain';

export class TooManyFollowsException extends DomainException {
  constructor(max: number) {
    super(`A reader can follow at most ${max} readers`);
  }
}
