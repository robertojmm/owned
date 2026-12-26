import type { NewPassword } from '@owned/account-domain';
import type { Nullish } from '@owned/custom-types';
import type { UserId } from '@owned/shared-kernel';

export abstract class Credentials {
  abstract findUserId(username: string): Promise<Nullish<UserId>>;
  abstract hash(password: NewPassword): Promise<string>;
  abstract replacePassword(userId: UserId, passwordHash: string): Promise<void>;
}
