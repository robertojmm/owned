import { createHash, randomBytes } from 'node:crypto';

import { RecoveryCodeSecrets } from '@owned/account-application';
import { RECOVERY_CODE_BYTES, RecoveryCode } from '@owned/account-domain';

export class CryptoRecoveryCodeSecrets extends RecoveryCodeSecrets {
  generate(): RecoveryCode {
    return RecoveryCode.fromRandomBytes(randomBytes(RECOVERY_CODE_BYTES));
  }

  hash(code: RecoveryCode): string {
    return createHash('sha256').update(code.value).digest('hex');
  }
}
