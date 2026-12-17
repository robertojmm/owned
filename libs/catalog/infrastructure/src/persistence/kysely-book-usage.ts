import { BookUsage } from '@owned/catalog-application';
import type { Nullish } from '@owned/custom-types';
import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import type { BookId, Isbn, UserId } from '@owned/shared-kernel';

const TABLES = ['ownedBook', 'wantedBook'] as const;

export class KyselyBookUsage extends BookUsage {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async isUsedByOthers(bookId: BookId, userId: UserId): Promise<boolean> {
    for (const table of TABLES) {
      const row = await this.uow.db
        .selectFrom(table)
        .select('id')
        .where('bookId', '=', bookId.toPrimitives())
        .where('userId', '!=', userId.toPrimitives())
        .limit(1)
        .executeTakeFirst();

      if (row) {
        return true;
      }
    }

    return false;
  }

  async setEdition(bookId: BookId, isbn: Nullish<Isbn>): Promise<void> {
    for (const table of TABLES) {
      await this.uow.db
        .updateTable(table)
        .set({ isbn: isbn?.toPrimitives() ?? null })
        .where('bookId', '=', bookId.toPrimitives())
        .execute();
    }
  }

  async remove(bookId: BookId): Promise<void> {
    for (const table of TABLES) {
      await this.uow.db.deleteFrom(table).where('bookId', '=', bookId.toPrimitives()).execute();
    }
  }
}
