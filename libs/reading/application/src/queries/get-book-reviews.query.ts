import { NotFoundException, Query } from '@owned/domain-driven-design-application';
import { BookId, UserId } from '@owned/shared-kernel';

import type { BookReadersReader } from '../ports/book-readers-reader';
import type { ReviewRepository } from '../ports/review.repository';
import { type BookReviewsView, toReviewView } from '../views/review-view';

export const SHOWN_REVIEWS = 30;

export interface GetBookReviewsInput {
  viewerId: string;
  bookId: string;
}

export class GetBookReviewsQuery extends Query<GetBookReviewsInput, BookReviewsView> {
  constructor(
    private readonly readers: BookReadersReader,
    private readonly reviews: ReviewRepository,
  ) {
    super();
  }

  async execute(input: GetBookReviewsInput): Promise<BookReviewsView> {
    const bookId = BookId.fromString(input.bookId);
    const viewerId = UserId.fromString(input.viewerId);

    if (!(await this.readers.isVisible(bookId, viewerId))) {
      throw new NotFoundException('Book', input.bookId);
    }

    const own = toReviewView(await this.reviews.find(viewerId, bookId));

    return {
      own,
      ownHelpfulCount: own ? await this.readers.countHelpful(bookId, viewerId) : 0,
      reviews: await this.readers.findReviews(bookId, viewerId, SHOWN_REVIEWS),
    };
  }
}
