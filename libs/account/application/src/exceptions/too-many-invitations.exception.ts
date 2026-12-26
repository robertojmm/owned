import { ConflictException } from '@owned/domain-driven-design-application';

export class TooManyInvitationsException extends ConflictException {
  constructor(max: number) {
    super(`No more than ${max} invitations can be waiting at once`);
  }
}
