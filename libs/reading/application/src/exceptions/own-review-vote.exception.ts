import { DomainException } from '@owned/domain-driven-design-domain';

export class OwnReviewVoteException extends DomainException {
  constructor() {
    super('A reader cannot find their own review helpful');
  }
}
