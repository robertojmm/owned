import { type UnitOfWork, UseCase } from '@owned/domain-driven-design-application';
import { Rating } from '@owned/reading-domain';
import { BookId, UserId } from '@owned/shared-kernel';

import { BookNotOwnedException } from '../exceptions/book-not-owned.exception';
import type { OwnedBooks } from '../ports/owned-books';
import type { ReadingRepository } from '../ports/reading.repository';
import { type ReadingHistoryView, toReadingHistoryView } from '../views/reading-history-view';

export interface RateBookInput {
  userId: string;
  bookId: string;
  rating: number;
}

export class RateBookUseCase extends UseCase<RateBookInput, ReadingHistoryView> {
  constructor(
    private readonly readings: ReadingRepository,
    private readonly ownedBooks: OwnedBooks,
    private readonly uow: UnitOfWork,
  ) {
    super();
  }

  async execute(input: RateBookInput): Promise<ReadingHistoryView> {
    const userId = UserId.fromString(input.userId);
    const bookId = BookId.fromString(input.bookId);
    const rating = Rating.fromNumber(input.rating);

    return this.uow.run(async () => {
      if (!(await this.ownedBooks.has(userId, bookId))) {
        throw new BookNotOwnedException(bookId);
      }

      const history = await this.readings.findForUpdate(userId, bookId);
      const changed = history.ratedWith(rating);
      await this.readings.save(userId, changed);

      return toReadingHistoryView(changed);
    });
  }
}
