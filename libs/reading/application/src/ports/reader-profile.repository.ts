import type { Nullish } from '@owned/custom-types';
import type { ReaderProfile } from '@owned/reading-domain';
import type { UserId } from '@owned/shared-kernel';

export abstract class ReaderProfileRepository {
  abstract find(userId: UserId): Promise<Nullish<ReaderProfile>>;
  abstract save(profile: ReaderProfile): Promise<void>;
}
