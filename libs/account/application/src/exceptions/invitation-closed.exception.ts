import { ConflictException } from '@owned/domain-driven-design-application';

export class InvitationClosedException extends ConflictException {
  constructor() {
    super('This invitation has expired, has been used, or never existed');
  }
}
