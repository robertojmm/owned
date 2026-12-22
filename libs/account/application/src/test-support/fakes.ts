import type { NewPassword } from '@owned/account-domain';
import { RecoveryCode } from '@owned/account-domain';
import type { Nullish } from '@owned/custom-types';
import { UserId } from '@owned/shared-kernel';

import { Credentials } from '../ports/credentials';
import { type PersonalData, PersonalDataReader } from '../ports/personal-data-reader';
import { RecoveryCodeRepository } from '../ports/recovery-code.repository';
import { RecoveryCodeSecrets } from '../ports/recovery-code-secrets';

export class InMemoryRecoveryCodes extends RecoveryCodeRepository {
  readonly saved = new Map<string, { hash: string; createdAt: Date }>();

  async findCreatedAt(userId: UserId): Promise<Nullish<Date>> {
    return this.saved.get(userId.toPrimitives())?.createdAt;
  }

  async save(userId: UserId, hash: string): Promise<void> {
    this.saved.set(userId.toPrimitives(), { hash, createdAt: new Date() });
  }

  async consume(userId: UserId, hash: string): Promise<boolean> {
    if (this.saved.get(userId.toPrimitives())?.hash !== hash) {
      return false;
    }

    return this.saved.delete(userId.toPrimitives());
  }
}

export class CountingSecrets extends RecoveryCodeSecrets {
  private count = 0;

  generate(): RecoveryCode {
    this.count++;

    return RecoveryCode.fromRandomBytes(Uint8Array.from({ length: 10 }, () => this.count));
  }

  hash(code: RecoveryCode): string {
    return `hashed:${code.value}`;
  }
}

export class InMemoryCredentials extends Credentials {
  readonly users = new Map<string, UserId>();
  readonly passwords = new Map<string, string>();

  async findUserId(username: string): Promise<Nullish<UserId>> {
    return this.users.get(username);
  }

  async replacePassword(userId: UserId, password: NewPassword): Promise<void> {
    this.passwords.set(userId.toPrimitives(), password.value);
  }

  add(username: string): UserId {
    const userId = UserId.generate();
    this.users.set(username, userId);

    return userId;
  }
}

export class InMemoryPersonalData extends PersonalDataReader {
  readonly data = new Map<string, PersonalData>();

  async read(userId: UserId): Promise<Nullish<PersonalData>> {
    return this.data.get(userId.toPrimitives());
  }
}
