import { DomainException } from '@owned/domain-driven-design-domain';

export class OwnReviewReportException extends DomainException {
  constructor() {
    super('A reader cannot report their own review');
  }
}
