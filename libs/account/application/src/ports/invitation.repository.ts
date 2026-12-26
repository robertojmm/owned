import type { UserId } from '@owned/shared-kernel';

export interface NewInvitation {
  hash: string;
  inviterId: UserId;
  createdAt: Date;
  expiresAt: Date;
}

export abstract class InvitationRepository {
  abstract lockInviter(inviterId: UserId): Promise<void>;
  abstract countWaiting(inviterId: UserId, now: Date): Promise<number>;
  abstract save(invitation: NewInvitation): Promise<void>;
  abstract isOpen(hash: string, now: Date): Promise<boolean>;
  abstract claim(hash: string, now: Date): Promise<boolean>;
  abstract release(hash: string): Promise<void>;
  abstract assign(hash: string, userId: UserId): Promise<void>;
  abstract deleteExpired(now: Date): Promise<number>;
}
