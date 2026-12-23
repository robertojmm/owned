import { UseCase } from '@owned/domain-driven-design-application';
import type { Notifier } from '@owned/notifications-application';

import { OwnReviewVoteException } from '../exceptions/own-review-vote.exception';
import { ReviewNotFoundException } from '../exceptions/review-not-found.exception';
import type { ReviewVotes } from '../ports/review-votes';

export interface MarkReviewHelpfulInput {
  voterId: string;
  reviewId: string;
  isHelpful: boolean;
}

export class MarkReviewHelpfulUseCase extends UseCase<MarkReviewHelpfulInput, void> {
  constructor(
    private readonly votes: ReviewVotes,
    private readonly notifier: Notifier,
  ) {
    super();
  }

  async execute({ voterId, reviewId, isHelpful }: MarkReviewHelpfulInput): Promise<void> {
    const review = await this.votes.findVotable(reviewId);

    if (!review) {
      throw new ReviewNotFoundException(reviewId);
    }
    if (review.authorId === voterId) {
      throw new OwnReviewVoteException();
    }

    if (isHelpful) {
      if (await this.votes.vote(reviewId, voterId)) {
        await this.notifier.markedHelpful(reviewId, review.authorId);
      }
    } else if (await this.votes.unvote(reviewId, voterId)) {
      await this.notifier.unmarkedHelpful(reviewId, review.authorId);
    }
  }
}
