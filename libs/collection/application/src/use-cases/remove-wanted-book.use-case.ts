import { UseCase } from '@owned/domain-driven-design-application';
import { Uuid } from '@owned/domain-driven-design-domain';
import { UserId } from '@owned/shared-kernel';

import type { CollectionRepository } from '../ports/collection.repository';

export interface RemoveWantedBookInput {
  userId: string;
  id: string;
}

export class RemoveWantedBookUseCase extends UseCase<RemoveWantedBookInput> {
  constructor(private readonly collection: CollectionRepository) {
    super();
  }

  execute({ userId, id }: RemoveWantedBookInput): Promise<void> {
    return this.collection.removeWantedBook(UserId.fromString(userId), Uuid.fromString(id));
  }
}
