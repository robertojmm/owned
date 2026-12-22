import type { RecoveryCode } from '@owned/account-domain';

export abstract class RecoveryCodeSecrets {
  abstract generate(): RecoveryCode;
  abstract hash(code: RecoveryCode): string;
}
