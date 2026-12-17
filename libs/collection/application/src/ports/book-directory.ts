import type { BookReference } from '@owned/collection-domain';
import type { UserId } from '@owned/shared-kernel';

export abstract class BookDirectory {
  abstract isKnown(reference: BookReference, userId: UserId): Promise<boolean>;
}
