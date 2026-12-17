import { BookDirectory } from '@owned/collection-application';
import type { BookReference } from '@owned/collection-domain';
import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';

export class KyselyBookDirectory extends BookDirectory {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async isKnown(reference: BookReference): Promise<boolean> {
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
          .executeTakeFirst()
      : await this.uow.db
          .selectFrom('book')
          .select('id')
          .where('id', '=', bookId)
          .executeTakeFirst();

    return row !== undefined;
  }
}
