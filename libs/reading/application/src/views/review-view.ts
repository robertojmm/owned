import type { Nullish } from '@owned/custom-types';
import type { Review, ReviewPrimitives } from '@owned/reading-domain';

import type { BookReview } from '../ports/book-readers-reader';

export type ReviewView = ReviewPrimitives;

export interface BookReviewsView {
  own: Nullish<ReviewView>;
  ownHelpfulCount: number;
  reviews: BookReview[];
}

export function toReviewView(review: Nullish<Review>): Nullish<ReviewView> {
  return review?.toPrimitives();
}
