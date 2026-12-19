import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { OwnedBooks } from '@owned/reading-application';
import type { BookId, UserId } from '@owned/shared-kernel';

export class KyselyOwnedBooks extends OwnedBooks {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async has(userId: UserId, bookId: BookId): Promise<boolean> {
    const row = await this.uow.db
      .selectFrom('ownedBook')
      .select('id')
      .where('userId', '=', userId.toPrimitives())
      .where('bookId', '=', bookId.toPrimitives())
      .limit(1)
      .executeTakeFirst();

    return row !== undefined;
  }
}
