import { DomainException } from '@owned/domain-driven-design-domain';

export class SameBookMergeException extends DomainException {
  constructor() {
    super('A book cannot be merged into itself');
  }
}
