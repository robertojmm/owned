import { BookDirectory } from '@owned/collection-application';
import type { BookReference } from '@owned/collection-domain';
import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { BookId, type Isbn, type UserId } from '@owned/shared-kernel';

export class KyselyBookDirectory extends BookDirectory {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async isKnown(reference: BookReference, userId: UserId): Promise<boolean> {
    const { bookId, isbn } = reference.toPrimitives();

    if (!bookId) {
      return false;
    }

    const row = isbn
      ? await this.uow.db
          .selectFrom('edition')
          .select('isbn')
          .where('isbn', '=', isbn)
          .where('bookId', '=', bookId)
          .where(({ or, eb }) =>
            or([eb('ownerId', 'is', null), eb('ownerId', '=', userId.toPrimitives())]),
          )
          .executeTakeFirst()
      : await this.uow.db
          .selectFrom('book')
          .select('id')
          .where('id', '=', bookId)
          .where(({ or, eb }) =>
            or([eb('ownerId', 'is', null), eb('ownerId', '=', userId.toPrimitives())]),
          )
          .executeTakeFirst();

    return row !== undefined;
  }

  async findBookIds(isbns: readonly Isbn[], userId: UserId): Promise<Map<string, BookId>> {
    if (isbns.length === 0) {
      return new Map();
    }

    const rows = await this.uow.db
      .selectFrom('edition')
      .select(['isbn', 'bookId', 'ownerId'])
      .where(
        'isbn',
        'in',
        isbns.map(isbn => isbn.toPrimitives()),
      )
      .where(({ or, eb }) =>
        or([eb('ownerId', 'is', null), eb('ownerId', '=', userId.toPrimitives())]),
      )
      .execute();

    const bookIds = new Map<string, BookId>();

    for (const { isbn, bookId, ownerId } of rows) {
      if (ownerId || !bookIds.has(isbn)) {
        bookIds.set(isbn, BookId.fromString(bookId));
      }
    }

    return bookIds;
  }
}
