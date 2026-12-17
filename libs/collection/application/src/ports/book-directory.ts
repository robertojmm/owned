import type { BookReference } from '@owned/collection-domain';
import type { BookId, Isbn, UserId } from '@owned/shared-kernel';

export abstract class BookDirectory {
  abstract isKnown(reference: BookReference, userId: UserId): Promise<boolean>;

  abstract findBookIds(isbns: readonly Isbn[], userId: UserId): Promise<Map<string, BookId>>;
}
