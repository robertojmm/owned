import type { NewPassword } from '@owned/account-domain';
import { RecoveryCode } from '@owned/account-domain';
import type { Nullish } from '@owned/custom-types';
import { Clock } from '@owned/domain-driven-design-application';
import { UserId } from '@owned/shared-kernel';

import { Credentials } from '../ports/credentials';
import { DemoAccounts, type OpenedDemo } from '../ports/demo-accounts';
import { DemoLibrary } from '../ports/demo-library';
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

export class FixedClock extends Clock {
  constructor(public time = new Date('2026-12-22T10:00:00Z')) {
    super();
  }

  now(): Date {
    return this.time;
  }
}

export class InMemoryDemoAccounts extends DemoAccounts {
  readonly opened = new Map<string, Date>();
  private count = 0;

  constructor(private readonly clock: Clock) {
    super();
  }

  async open(): Promise<OpenedDemo> {
    this.count += 1;
    const userId = `demo-${this.count}`;
    this.opened.set(userId, this.clock.now());

    return { userId, cookies: [`session=${userId}`] };
  }

  async countOpenedSince(since: Date): Promise<number> {
    return [...this.opened.values()].filter(openedAt => openedAt >= since).length;
  }

  async close(userId: string): Promise<void> {
    this.opened.delete(userId);
  }

  async closeOpenedBefore(before: Date): Promise<number> {
    const expired = [...this.opened].filter(([, openedAt]) => openedAt < before);

    for (const [userId] of expired) {
      this.opened.delete(userId);
    }

    return expired.length;
  }
}

export class RecordedDemoLibrary extends DemoLibrary {
  readonly filled: { userId: string; today: Date }[] = [];
  error: Error | undefined;

  async fill(userId: string, today: Date): Promise<void> {
    if (this.error) {
      throw this.error;
    }

    this.filled.push({ userId, today });
  }
}
