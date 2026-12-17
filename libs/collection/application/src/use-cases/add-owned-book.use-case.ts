import { OwnedBook } from '@owned/collection-domain';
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
    const { userId, reference } = parseBookInput(input);
    const book = OwnedBook.create(userId, reference, input.label);

    const entry = await this.uow.run(async () => {
      await ensureIsKnown(this.directory, reference, userId);

      const { ownedBooks, wantedBooks } = await this.collection.findByBook(userId, reference);

      if (!reference.hasEdition && ownedBooks.some(owned => owned.reference.hasEdition)) {
        throw new AlreadyOwnedException(reference);
      }

      const existing = ownedBooks.find(owned => owned.reference.isEqualTo(reference));

      if (!existing) {
        await this.collection.addOwnedBook(userId, book);
      }

      for (const owned of ownedBooks.filter(owned => owned.isCompletedBy(reference))) {
        await this.collection.removeOwnedBook(userId, owned.id);
      }

      for (const wanted of wantedBooks.filter(wanted => wanted.isSatisfiedBy(reference))) {
        await this.collection.removeWantedBook(userId, wanted.id);
      }

      return { id: (existing ?? book).id.toPrimitives() };
    });

    if (input.isbn && !reference.isIdentified) {
      await this.identification.request([Isbn.fromString(input.isbn)], {
        delayInSeconds: IDENTIFICATION_DELAY_IN_SECONDS,
      });
    }

    return entry;
  }
}
