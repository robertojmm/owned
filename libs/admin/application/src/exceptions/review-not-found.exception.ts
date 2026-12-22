import { NotFoundException } from '@owned/domain-driven-design-application';

export class ModeratedReviewNotFoundException extends NotFoundException {
  constructor(userId: string, bookId: string) {
    super('Review', `${userId}/${bookId}`);
  }
}
