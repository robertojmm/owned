import { TooManyRequestsException } from '@owned/domain-driven-design-application';

export class TooManySignUpsException extends TooManyRequestsException {
  constructor() {
    super('Too many accounts have been created from this network today');
  }
}
