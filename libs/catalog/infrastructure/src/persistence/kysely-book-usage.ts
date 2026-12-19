import { BookUsage } from '@owned/catalog-application';
import type { Nullish } from '@owned/custom-types';
import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import type { BookId, Isbn, UserId } from '@owned/shared-kernel';
import type { EntryJournal } from '@owned/sync-journal';

const TABLES = ['ownedBook', 'wantedBook'] as const;
const LISTS = { ownedBook: 'owned', wantedBook: 'wanted' } as const;

export class KyselyBookUsage extends BookUsage {
  constructor(
    private readonly uow: KyselyUnitOfWork<Database>,
    private readonly journal: EntryJournal,
  ) {
    super();
  }

  async isUsedByOthers(bookId: BookId, userId: UserId): Promise<boolean> {
    for (const table of [...TABLES, 'reading'] as const) {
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
    await this.change(bookId, async table => {
      await this.joinEntries(table, bookId, isbn);
      await this.uow.db
        .updateTable(table)
        .set({ isbn: isbn?.toPrimitives() ?? null })
        .where('bookId', '=', bookId.toPrimitives())
        .execute();
    });
  }

  async remove(bookId: BookId): Promise<void> {
    await this.change(bookId, table =>
      this.uow.db.deleteFrom(table).where('bookId', '=', bookId.toPrimitives()).execute(),
    );
  }

  private async joinEntries(
    table: (typeof TABLES)[number],
    bookId: BookId,
    isbn: Nullish<Isbn>,
  ): Promise<void> {
    const id = bookId.toPrimitives();

    await this.uow.db
      .deleteFrom(table)
      .where('bookId', '=', id)
      .where('id', 'not in', db =>
        db
          .selectFrom(table)
          .select('id')
          .distinctOn('userId')
          .where('bookId', '=', id)
          .orderBy('userId')
          .orderBy('createdAt')
          .orderBy('id'),
      )
      .execute();

    if (isbn) {
      await this.uow.db
        .deleteFrom(table)
        .where('isbn', '=', isbn.toPrimitives())
        .where('bookId', 'is distinct from', id)
        .where('userId', 'in', db => db.selectFrom(table).select('userId').where('bookId', '=', id))
        .execute();
    }
  }

  private async change(
    bookId: BookId,
    write: (table: (typeof TABLES)[number]) => Promise<unknown>,
  ): Promise<void> {
    await this.uow.run(async () => {
      for (const table of TABLES) {
        const before = await this.findEntries(table, bookId);
        await write(table);
        const after = await this.findEntries(table, bookId);

        for (const { userId, isbn } of [...before, ...after]) {
          this.journal.touch(userId, LISTS[table], { bookId: bookId.toPrimitives(), isbn });
        }
      }
    });
  }

  private findEntries(table: (typeof TABLES)[number], bookId: BookId) {
    return this.uow.db
      .selectFrom(table)
      .select(['userId', 'isbn'])
      .where('bookId', '=', bookId.toPrimitives())
      .execute();
  }
}
