import { NotFoundException, Query } from '@owned/domain-driven-design-application';
import { BookId, UserId } from '@owned/shared-kernel';

import type { BookReaders, BookReadersReader } from '../ports/book-readers-reader';

export const SHOWN_READERS = 8;

export interface GetBookReadersInput {
  viewerId: string;
  bookId: string;
}

export class GetBookReadersQuery extends Query<GetBookReadersInput, BookReaders> {
  constructor(private readonly readers: BookReadersReader) {
    super();
  }

  async execute(input: GetBookReadersInput): Promise<BookReaders> {
    const bookId = BookId.fromString(input.bookId);
    const viewerId = UserId.fromString(input.viewerId);

    if (!(await this.readers.isVisible(bookId, viewerId))) {
      throw new NotFoundException('Book', input.bookId);
    }

    return this.readers.findReaders(bookId, viewerId, SHOWN_READERS);
  }
}
