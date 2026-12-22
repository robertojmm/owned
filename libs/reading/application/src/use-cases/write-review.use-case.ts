import { type UnitOfWork, UseCase } from '@owned/domain-driven-design-application';
import { NotReadException, Review } from '@owned/reading-domain';
import { BookId, UserId } from '@owned/shared-kernel';

import { BookNotOwnedException } from '../exceptions/book-not-owned.exception';
import type { OwnedBooks } from '../ports/owned-books';
import type { ReadingRepository } from '../ports/reading.repository';
import type { ReviewRepository } from '../ports/review.repository';
import type { ReviewView } from '../views/review-view';

export interface WriteReviewInput {
  userId: string;
  bookId: string;
  text: string;
  hasSpoilers: boolean;
}

export class WriteReviewUseCase extends UseCase<WriteReviewInput, ReviewView> {
  constructor(
    private readonly reviews: ReviewRepository,
    private readonly readings: ReadingRepository,
    private readonly ownedBooks: OwnedBooks,
    private readonly uow: UnitOfWork,
  ) {
    super();
  }

  async execute(input: WriteReviewInput): Promise<ReviewView> {
    const userId = UserId.fromString(input.userId);
    const bookId = BookId.fromString(input.bookId);
    const review = Review.create(input.text, input.hasSpoilers);

    return this.uow.run(async () => {
      if (!(await this.ownedBooks.has(userId, bookId))) {
        throw new BookNotOwnedException(bookId);
      }
      if (!(await this.readings.findForUpdate(userId, bookId)).isRead) {
        throw new NotReadException();
      }

      await this.reviews.save(userId, bookId, review);

      return review.toPrimitives();
    });
  }
}
