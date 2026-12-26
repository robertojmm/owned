import { type Clock, UseCase } from '@owned/domain-driven-design-application';

import type { InvitationRepository } from '../ports/invitation.repository';

export class DeleteExpiredInvitationsUseCase extends UseCase<void, { deletedCount: number }> {
  constructor(
    private readonly invitations: InvitationRepository,
    private readonly clock: Clock,
  ) {
    super();
  }

  async execute(): Promise<{ deletedCount: number }> {
    return { deletedCount: await this.invitations.deleteExpired(this.clock.now()) };
  }
}
