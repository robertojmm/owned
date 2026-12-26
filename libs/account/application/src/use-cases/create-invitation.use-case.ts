import { type Clock, type UnitOfWork, UseCase } from '@owned/domain-driven-design-application';
import { UserId } from '@owned/shared-kernel';

import { TooManyInvitationsException } from '../exceptions/too-many-invitations.exception';
import type { InvitationRepository } from '../ports/invitation.repository';
import type { InvitationSecrets } from '../ports/invitation-secrets';

export const MAX_WAITING_INVITATIONS = 3;
export const INVITATION_LIFETIME_IN_DAYS = 7;
const ONE_DAY_IN_MS = 24 * 60 * 60 * 1000;

export interface CreateInvitationInput {
  userId: string;
  isAdmin: boolean;
}

export interface InvitationView {
  code: string;
  expiresAt: string;
}

export class CreateInvitationUseCase extends UseCase<CreateInvitationInput, InvitationView> {
  constructor(
    private readonly invitations: InvitationRepository,
    private readonly secrets: InvitationSecrets,
    private readonly uow: UnitOfWork,
    private readonly clock: Clock,
  ) {
    super();
  }

  async execute({ userId, isAdmin }: CreateInvitationInput): Promise<InvitationView> {
    const inviterId = UserId.fromString(userId);
    const code = this.secrets.generate();
    const now = this.clock.now();
    const expiresAt = new Date(now.getTime() + INVITATION_LIFETIME_IN_DAYS * ONE_DAY_IN_MS);

    await this.uow.run(async () => {
      await this.invitations.lockInviter(inviterId);

      if (
        !isAdmin &&
        (await this.invitations.countWaiting(inviterId, now)) >= MAX_WAITING_INVITATIONS
      ) {
        throw new TooManyInvitationsException(MAX_WAITING_INVITATIONS);
      }

      await this.invitations.save({
        hash: this.secrets.hash(code),
        inviterId,
        createdAt: now,
        expiresAt,
      });
    });

    return { code: code.toString(), expiresAt: expiresAt.toISOString() };
  }
}
