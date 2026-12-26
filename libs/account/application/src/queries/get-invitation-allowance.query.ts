import { type Clock, Query } from '@owned/domain-driven-design-application';
import { UserId } from '@owned/shared-kernel';

import type { InvitationRepository } from '../ports/invitation.repository';
import { MAX_WAITING_INVITATIONS } from '../use-cases/create-invitation.use-case';

export interface GetInvitationAllowanceInput {
  userId: string;
  isAdmin: boolean;
}

export interface InvitationAllowanceView {
  waitingCount: number;
  maxWaiting: number | null;
}

export class GetInvitationAllowanceQuery extends Query<
  GetInvitationAllowanceInput,
  InvitationAllowanceView
> {
  constructor(
    private readonly invitations: InvitationRepository,
    private readonly clock: Clock,
  ) {
    super();
  }

  async execute({
    userId,
    isAdmin,
  }: GetInvitationAllowanceInput): Promise<InvitationAllowanceView> {
    return {
      waitingCount: await this.invitations.countWaiting(
        UserId.fromString(userId),
        this.clock.now(),
      ),
      maxWaiting: isAdmin ? null : MAX_WAITING_INVITATIONS,
    };
  }
}
