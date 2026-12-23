import { NotFoundException } from '@owned/domain-driven-design-application';

export class ReviewNotFoundException extends NotFoundException {
  constructor(reviewId: string) {
    super('Review', reviewId);
  }
}
