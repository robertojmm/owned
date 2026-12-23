import { UseCase } from '@owned/domain-driven-design-application';

import { OwnReviewVoteException } from '../exceptions/own-review-vote.exception';
import { ReviewNotFoundException } from '../exceptions/review-not-found.exception';
import type { ReviewVotes } from '../ports/review-votes';

export interface MarkReviewHelpfulInput {
  voterId: string;
  reviewId: string;
  isHelpful: boolean;
}

export class MarkReviewHelpfulUseCase extends UseCase<MarkReviewHelpfulInput, void> {
  constructor(private readonly votes: ReviewVotes) {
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

    await (isHelpful ? this.votes.vote(reviewId, voterId) : this.votes.unvote(reviewId, voterId));
  }
}
