import { NotFoundException } from '@owned/domain-driven-design-application';

export class CatalogBookNotFoundException extends NotFoundException {
  constructor(id: string) {
    super('Common book', id);
  }
}
