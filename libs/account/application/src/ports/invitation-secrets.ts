import type { InvitationCode } from '@owned/account-domain';

export abstract class InvitationSecrets {
  abstract generate(): InvitationCode;
  abstract hash(code: InvitationCode): string;
}
