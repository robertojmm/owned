import type { NewPassword } from '@owned/account-domain';
import { InvitationCode, RecoveryCode } from '@owned/account-domain';
import type { Nullish } from '@owned/custom-types';
import { Clock, UnitOfWork } from '@owned/domain-driven-design-application';
import { UserId } from '@owned/shared-kernel';

import { Credentials } from '../ports/credentials';
import { DemoAccounts, type OpenedDemo } from '../ports/demo-accounts';
import { DemoLibrary } from '../ports/demo-library';
import { InvitationRepository, type NewInvitation } from '../ports/invitation.repository';
import { InvitationSecrets } from '../ports/invitation-secrets';
import { type PersonalData, PersonalDataReader } from '../ports/personal-data-reader';
import { RecoveryCodeRepository } from '../ports/recovery-code.repository';
import { RecoveryCodeSecrets } from '../ports/recovery-code-secrets';
import { type CreatedAccount, type NewAccount, SignUps } from '../ports/sign-ups';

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

  async hash(password: NewPassword): Promise<string> {
    return password.value;
  }

  async replacePassword(userId: UserId, passwordHash: string): Promise<void> {
    this.passwords.set(userId.toPrimitives(), passwordHash);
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

export interface StoredInvitation {
  inviterId: string;
  expiresAt: Date;
  usedAt: Nullish<Date>;
  userId: Nullish<string>;
}

export class InMemoryInvitations extends InvitationRepository {
  readonly saved = new Map<string, StoredInvitation>();
  readonly locked: string[] = [];

  async lockInviter(inviterId: UserId): Promise<void> {
    this.locked.push(inviterId.toPrimitives());
  }

  async countWaiting(inviterId: UserId, now: Date): Promise<number> {
    return [...this.saved.values()].filter(
      invitation =>
        invitation.inviterId === inviterId.toPrimitives() &&
        !invitation.usedAt &&
        invitation.expiresAt > now,
    ).length;
  }

  async save({ hash, inviterId, expiresAt }: NewInvitation): Promise<void> {
    this.saved.set(hash, {
      inviterId: inviterId.toPrimitives(),
      expiresAt,
      usedAt: undefined,
      userId: undefined,
    });
  }

  async isOpen(hash: string, now: Date): Promise<boolean> {
    const invitation = this.saved.get(hash);

    return Boolean(invitation && !invitation.usedAt && invitation.expiresAt > now);
  }

  async claim(hash: string, now: Date): Promise<boolean> {
    const invitation = this.saved.get(hash);

    if (!invitation || invitation.usedAt || invitation.expiresAt <= now) {
      return false;
    }

    invitation.usedAt = now;

    return true;
  }

  async release(hash: string): Promise<void> {
    const invitation = this.saved.get(hash);

    if (invitation && !invitation.userId) {
      invitation.usedAt = undefined;
    }
  }

  async assign(hash: string, userId: UserId): Promise<void> {
    const invitation = this.saved.get(hash);

    if (invitation) {
      invitation.userId = userId.toPrimitives();
    }
  }

  async deleteExpired(now: Date): Promise<number> {
    const expired = [...this.saved].filter(
      ([, invitation]) => !invitation.usedAt && invitation.expiresAt <= now,
    );

    for (const [hash] of expired) {
      this.saved.delete(hash);
    }

    return expired.length;
  }
}

export class CountingInvitationSecrets extends InvitationSecrets {
  private count = 0;

  generate(): InvitationCode {
    this.count++;

    return InvitationCode.fromString(String(this.count).padStart(32, 'a'));
  }

  hash(code: InvitationCode): string {
    return `hashed:${code.value}`;
  }
}

export class InMemorySignUps extends SignUps {
  readonly accounts = new Map<string, UserId>();
  error: Error | undefined;

  async create({ username }: NewAccount): Promise<CreatedAccount> {
    if (this.error) {
      throw this.error;
    }

    const userId = UserId.generate();
    this.accounts.set(username, userId);

    return { userId, cookies: [`session=${username}`] };
  }
}

export class ImmediateUnitOfWork extends UnitOfWork {
  runs = 0;

  async run<Result>(work: () => Promise<Result>): Promise<Result> {
    this.runs++;

    return work();
  }
}
