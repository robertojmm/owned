import { createHash, randomBytes } from 'node:crypto';

import { InvitationSecrets } from '@owned/account-application';
import { INVITATION_CODE_BYTES, InvitationCode } from '@owned/account-domain';

export class CryptoInvitationSecrets extends InvitationSecrets {
  generate(): InvitationCode {
    return InvitationCode.fromString(randomBytes(INVITATION_CODE_BYTES).toString('base64url'));
  }

  hash(code: InvitationCode): string {
    return createHash('sha256').update(code.value).digest('hex');
  }
}
