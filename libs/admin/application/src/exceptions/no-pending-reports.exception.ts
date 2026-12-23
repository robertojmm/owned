import { NotFoundException } from '@owned/domain-driven-design-application';

export class NoPendingReportsException extends NotFoundException {
  constructor(reviewId: string) {
    super('Pending reports of review', reviewId);
  }
}
