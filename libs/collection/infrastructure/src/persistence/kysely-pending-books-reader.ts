import { PendingBooksReader } from '@owned/collection-application';
import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { Isbn, UserId } from '@owned/shared-kernel';

export class KyselyPendingBooksReader extends PendingBooksReader {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async findIsbns(): Promise<Isbn[]> {
    const rows = await this.uow.db
      .selectFrom('ownedBook')
      .select('isbn')
      .where('bookId', 'is', null)
      .union(this.uow.db.selectFrom('wantedBook').select('isbn').where('bookId', 'is', null))
      .orderBy('isbn')
      .execute();

    return rows.flatMap(({ isbn }) => (isbn ? [Isbn.fromString(isbn)] : []));
  }

  async findReaders(isbn: Isbn): Promise<UserId[]> {
    const rows = await this.uow.db
      .selectFrom('ownedBook')
      .select('userId')
      .where('bookId', 'is', null)
      .where('isbn', '=', isbn.toPrimitives())
      .union(
        this.uow.db
          .selectFrom('wantedBook')
          .select('userId')
          .where('bookId', 'is', null)
          .where('isbn', '=', isbn.toPrimitives()),
      )
      .orderBy('userId')
      .execute();

    return rows.map(({ userId }) => UserId.fromString(userId));
  }
}
