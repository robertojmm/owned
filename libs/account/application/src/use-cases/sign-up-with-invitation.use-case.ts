import { InvalidInvitationCodeException, InvitationCode, NewPassword } from '@owned/account-domain';
import { type Clock, UseCase } from '@owned/domain-driven-design-application';

import { InvitationClosedException } from '../exceptions/invitation-closed.exception';
import type { InvitationRepository } from '../ports/invitation.repository';
import type { InvitationSecrets } from '../ports/invitation-secrets';
import type { ClientHeaders, SignUps } from '../ports/sign-ups';

export interface SignUpWithInvitationInput {
  code: string;
  username: string;
  password: string;
  client: ClientHeaders;
}

export interface SignedUp {
  cookies: string[];
}

export class SignUpWithInvitationUseCase extends UseCase<SignUpWithInvitationInput, SignedUp> {
  constructor(
    private readonly invitations: InvitationRepository,
    private readonly secrets: InvitationSecrets,
    private readonly signUps: SignUps,
    private readonly clock: Clock,
  ) {
    super();
  }

  async execute({
    code,
    username,
    password,
    client,
  }: SignUpWithInvitationInput): Promise<SignedUp> {
    const hash = this.hashOf(code);
    const newPassword = NewPassword.create(password);

    if (!(await this.invitations.claim(hash, this.clock.now()))) {
      throw new InvitationClosedException();
    }

    let account: Awaited<ReturnType<SignUps['create']>>;

    try {
      account = await this.signUps.create({ username, password: newPassword, client });
    } catch (error) {
      await this.invitations.release(hash);
      throw error;
    }

    await this.invitations.assign(hash, account.userId);

    return { cookies: account.cookies };
  }

  private hashOf(code: string): string {
    try {
      return this.secrets.hash(InvitationCode.fromString(code));
    } catch (error) {
      if (error instanceof InvalidInvitationCodeException) {
        throw new InvitationClosedException();
      }

      throw error;
    }
  }
}
