import { OwnedBook } from '@owned/collection-domain';
import { type UnitOfWork, UseCase } from '@owned/domain-driven-design-application';

import { type BookInput, ensureIsKnown, parseBookInput } from '../inputs/book-input';
import type { BookDirectory } from '../ports/book-directory';
import type { CollectionRepository } from '../ports/collection.repository';

export class AddOwnedBookUseCase extends UseCase<BookInput, { id: string }> {
  constructor(
    private readonly collection: CollectionRepository,
    private readonly directory: BookDirectory,
    private readonly uow: UnitOfWork,
  ) {
    super();
  }

  async execute(input: BookInput): Promise<{ id: string }> {
    const { userId, bookId, reference } = parseBookInput(input);
    const book = OwnedBook.create(userId, reference);

    await this.uow.run(async () => {
      await ensureIsKnown(this.directory, reference);
      await this.collection.addOwnedBook(userId, book);

      const { wantedBooks } = await this.collection.findByBook(userId, bookId);

      for (const wanted of wantedBooks.filter(wanted => wanted.isSatisfiedBy(reference))) {
        await this.collection.removeWantedBook(userId, wanted.id);
      }
    });

    return { id: book.id.toPrimitives() };
  }
}
