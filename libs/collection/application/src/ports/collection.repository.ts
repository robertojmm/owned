import type {
  BookReference,
  CollectionChange,
  MatchingEntries,
  OwnedBook,
  WantedBook,
} from '@owned/collection-domain';
import type { Uuid } from '@owned/domain-driven-design-domain';
import type { UserId } from '@owned/shared-kernel';

export abstract class CollectionRepository {
  abstract findByBook(userId: UserId, book: BookReference): Promise<MatchingEntries>;
  abstract findPending(userId: UserId): Promise<MatchingEntries>;
  abstract apply(userId: UserId, change: CollectionChange): Promise<void>;
  abstract addOwnedBook(userId: UserId, book: OwnedBook): Promise<void>;
  abstract addWantedBook(userId: UserId, book: WantedBook): Promise<void>;
  abstract removeOwnedBook(userId: UserId, id: Uuid): Promise<void>;
  abstract removeWantedBook(userId: UserId, id: Uuid): Promise<void>;
}
