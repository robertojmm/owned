import { type Clock, type UnitOfWork, UseCase } from '@owned/domain-driven-design-application';
import { Reading, type ReadingPrimitives } from '@owned/reading-domain';
import { BookId, UserId } from '@owned/shared-kernel';

import { BookNotOwnedException } from '../exceptions/book-not-owned.exception';
import type { OwnedBooks } from '../ports/owned-books';
import type { ReadingRepository } from '../ports/reading.repository';
import { type ReadingHistoryView, toReadingHistoryView } from '../views/reading-history-view';

export interface SaveReadingInput extends ReadingPrimitives {
  userId: string;
  bookId: string;
}

export class SaveReadingUseCase extends UseCase<SaveReadingInput, ReadingHistoryView> {
  constructor(
    private readonly readings: ReadingRepository,
    private readonly ownedBooks: OwnedBooks,
    private readonly uow: UnitOfWork,
    private readonly clock: Clock,
  ) {
    super();
  }

  async execute(input: SaveReadingInput): Promise<ReadingHistoryView> {
    const userId = UserId.fromString(input.userId);
    const bookId = BookId.fromString(input.bookId);
    const reading = Reading.fromPrimitives(input);

    return this.uow.run(async () => {
      if (!(await this.ownedBooks.has(userId, bookId))) {
        throw new BookNotOwnedException(bookId);
      }

      const history = await this.readings.findForUpdate(userId, bookId);
      const changed = history.withReading(reading, this.clock.now());
      await this.readings.save(userId, changed);

      return toReadingHistoryView(changed);
    });
  }
}
