import { ALREADY_OWNED, CollectionChanges } from '@owned/collection-domain';
import { type UnitOfWork, UseCase } from '@owned/domain-driven-design-application';
import { Isbn } from '@owned/shared-kernel';

import { AlreadyOwnedException } from '../exceptions/already-owned.exception';
import { type BookInput, ensureIsKnown, parseBookInput } from '../inputs/book-input';
import type { BookDirectory } from '../ports/book-directory';
import type { CollectionRepository } from '../ports/collection.repository';
import type { IdentificationQueue } from '../ports/identification-queue';
import { IDENTIFICATION_DELAY_IN_SECONDS } from './identification-delay';

export class AddOwnedBookUseCase extends UseCase<BookInput, { id: string }> {
  constructor(
    private readonly collection: CollectionRepository,
    private readonly directory: BookDirectory,
    private readonly uow: UnitOfWork,
    private readonly identification: IdentificationQueue,
  ) {
    super();
  }

  async execute(input: BookInput): Promise<{ id: string }> {
    const { userId, reference, formats } = parseBookInput(input);

    const { id, isPending } = await this.uow.run(async () => {
      await ensureIsKnown(this.directory, reference, userId);
      const entries = await this.collection.findByBook(userId, reference);
      const change = CollectionChanges.owning(reference, entries, input.label, formats);

      if (change === ALREADY_OWNED) {
        throw new AlreadyOwnedException(reference);
      }

      return {
        id: await this.collection.apply(userId, change),
        isPending: !change.entry.reference.isIdentified,
      };
    });

    if (input.isbn && isPending) {
      await this.identification.request([Isbn.fromString(input.isbn)], {
        delayInSeconds: IDENTIFICATION_DELAY_IN_SECONDS,
      });
    }

    return { id: id.toPrimitives() };
  }
}
