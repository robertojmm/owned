import { Query } from '@owned/domain-driven-design-application';

import { PrivateBookNotFoundException } from '../exceptions/private-book-not-found.exception';
import type { CatalogCuration, CommonEdition } from '../ports/catalog-curation';

export interface CheckSharingInput {
  userId: string;
  bookId: string;
}

export interface SharingView {
  alreadyCommon: CommonEdition[];
}

export class CheckSharingQuery extends Query<CheckSharingInput, SharingView> {
  constructor(private readonly catalog: CatalogCuration) {
    super();
  }

  async execute({ userId, bookId }: CheckSharingInput): Promise<SharingView> {
    const book = await this.catalog.findPrivate(bookId, userId);

    if (!book) {
      throw new PrivateBookNotFoundException(bookId);
    }

    return {
      alreadyCommon: await this.catalog.findCommonEditions(book.editions.map(({ isbn }) => isbn)),
    };
  }
}
