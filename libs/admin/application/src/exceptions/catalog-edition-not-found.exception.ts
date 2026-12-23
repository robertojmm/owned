import { NotFoundException } from '@owned/domain-driven-design-application';

export class CatalogEditionNotFoundException extends NotFoundException {
  constructor(isbn: string) {
    super('Common edition', isbn);
  }
}
