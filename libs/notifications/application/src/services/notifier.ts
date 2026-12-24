import type { ReviewRule } from '../value-objects/review-rule';

export interface Takedown {
  authorId: string;
  bookId: string;
  rule: ReviewRule;
  explanation?: string;
}

export abstract class Notifier {
  abstract followed(followerId: string, followedId: string): Promise<void>;
  abstract unfollowed(followerId: string, followedId: string): Promise<void>;
  abstract markedHelpful(reviewId: string, authorId: string): Promise<void>;
  abstract unmarkedHelpful(reviewId: string, authorId: string): Promise<void>;
  abstract reviewTakenDown(takedown: Takedown): Promise<void>;
  abstract reviewReported(): Promise<void>;
}
