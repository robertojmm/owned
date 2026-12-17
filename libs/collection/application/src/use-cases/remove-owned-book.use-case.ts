import { UseCase } from '@owned/domain-driven-design-application';
import { Uuid } from '@owned/domain-driven-design-domain';
import { UserId } from '@owned/shared-kernel';

import type { CollectionRepository } from '../ports/collection.repository';

export interface RemoveOwnedBookInput {
  userId: string;
  id: string;
}

export class RemoveOwnedBookUseCase extends UseCase<RemoveOwnedBookInput> {
  constructor(private readonly collection: CollectionRepository) {
    super();
  }

  execute({ userId, id }: RemoveOwnedBookInput): Promise<void> {
    return this.collection.removeOwnedBook(UserId.fromString(userId), Uuid.fromString(id));
  }
}
