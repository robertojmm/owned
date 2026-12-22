import { UseCase } from '@owned/domain-driven-design-application';
import { BookId, UserId } from '@owned/shared-kernel';

import type { ReviewRepository } from '../ports/review.repository';

export interface RemoveReviewInput {
  userId: string;
  bookId: string;
}

export class RemoveReviewUseCase extends UseCase<RemoveReviewInput> {
  constructor(private readonly reviews: ReviewRepository) {
    super();
  }

  async execute(input: RemoveReviewInput): Promise<void> {
    await this.reviews.remove(UserId.fromString(input.userId), BookId.fromString(input.bookId));
  }
}
