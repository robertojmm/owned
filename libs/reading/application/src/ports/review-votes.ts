export interface VotableReview {
  authorId: string;
}

export abstract class ReviewVotes {
  abstract findVotable(reviewId: string): Promise<VotableReview | undefined>;
  abstract vote(reviewId: string, voterId: string): Promise<boolean>;
  abstract unvote(reviewId: string, voterId: string): Promise<boolean>;
}
