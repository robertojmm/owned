import { NotFoundException } from '@owned/domain-driven-design-application';

export class SuggestionNotFoundException extends NotFoundException {
  constructor(id: string) {
    super('Pending suggestion', id);
  }
}
