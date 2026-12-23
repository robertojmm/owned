import { NotFoundException } from '@owned/domain-driven-design-application';

export class ReaderNotFoundException extends NotFoundException {
  constructor(username: string) {
    super('Public reader', username);
  }
}
