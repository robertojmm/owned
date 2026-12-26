import type { NewPassword } from '@owned/account-domain';
import type { UserId } from '@owned/shared-kernel';

export type ClientHeaders = Record<string, string | undefined>;

export interface NewAccount {
  username: string;
  password: NewPassword;
  client: ClientHeaders;
}

export interface CreatedAccount {
  userId: UserId;
  cookies: string[];
}

export abstract class SignUps {
  abstract create(account: NewAccount): Promise<CreatedAccount>;
}
