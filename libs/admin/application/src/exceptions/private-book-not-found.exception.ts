import { NotFoundException } from '@owned/domain-driven-design-application';

export class PrivateBookNotFoundException extends NotFoundException {
  constructor(id: string) {
    super('Book added by hand', id);
  }
}
