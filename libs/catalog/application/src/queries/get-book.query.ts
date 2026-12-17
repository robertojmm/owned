import { NotFoundException, Query } from '@owned/domain-driven-design-application';
import { BookId, UserId } from '@owned/shared-kernel';

import type { CatalogRepository } from '../ports/catalog.repository';
import { type BookView, toBookView } from '../views/book-view';

export interface GetBookInput {
  id: string;
  userId: string;
}

export class GetBookQuery extends Query<GetBookInput, BookView> {
  constructor(private readonly catalog: CatalogRepository) {
    super();
  }

  async execute({ id, userId }: GetBookInput): Promise<BookView> {
    const book = await this.catalog.findBook(BookId.fromString(id), UserId.fromString(userId));

    if (!book) {
      throw new NotFoundException('Book', id);
    }

    return toBookView(book);
  }
}
