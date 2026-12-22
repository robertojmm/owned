import { NotFoundException } from '@owned/domain-driven-design-application';

export class ManagedReaderNotFoundException extends NotFoundException {
  constructor(userId: string) {
    super('Reader', userId);
  }
}
