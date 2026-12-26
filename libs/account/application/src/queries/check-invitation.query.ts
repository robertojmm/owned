import { InvalidInvitationCodeException, InvitationCode } from '@owned/account-domain';
import { type Clock, Query } from '@owned/domain-driven-design-application';

import type { InvitationRepository } from '../ports/invitation.repository';
import type { InvitationSecrets } from '../ports/invitation-secrets';

export interface CheckInvitationInput {
  code: string;
}

export class CheckInvitationQuery extends Query<CheckInvitationInput, { isOpen: boolean }> {
  constructor(
    private readonly invitations: InvitationRepository,
    private readonly secrets: InvitationSecrets,
    private readonly clock: Clock,
  ) {
    super();
  }

  async execute({ code }: CheckInvitationInput): Promise<{ isOpen: boolean }> {
    try {
      const hash = this.secrets.hash(InvitationCode.fromString(code));

      return { isOpen: await this.invitations.isOpen(hash, this.clock.now()) };
    } catch (error) {
      if (error instanceof InvalidInvitationCodeException) {
        return { isOpen: false };
      }

      throw error;
    }
  }
}
