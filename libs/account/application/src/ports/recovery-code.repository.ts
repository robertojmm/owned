import type { Nullish } from '@owned/custom-types';
import type { UserId } from '@owned/shared-kernel';

export abstract class RecoveryCodeRepository {
  abstract findCreatedAt(userId: UserId): Promise<Nullish<Date>>;
  abstract save(userId: UserId, hash: string): Promise<void>;
  abstract consume(userId: UserId, hash: string): Promise<boolean>;
}
