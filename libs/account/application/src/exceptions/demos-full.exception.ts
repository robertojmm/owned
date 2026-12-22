import { UnavailableException } from '@owned/domain-driven-design-application';

export class DemosFullException extends UnavailableException {
  constructor() {
    super('Too many demo accounts are open at the moment');
  }
}
