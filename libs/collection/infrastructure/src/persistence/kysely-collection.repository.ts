import { type RawBuilder, sql } from 'kysely';

import { CollectionRepository } from '@owned/collection-application';
import {
  BookReference,
  type CollectionChange,
  Formats,
  type MatchingEntries,
  OwnedBook,
  WantedBook,
} from '@owned/collection-domain';
import type { Database } from '@owned/database';
import { Uuid } from '@owned/domain-driven-design-domain';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import type { UserId } from '@owned/shared-kernel';
import type { EntryJournal } from '@owned/sync-journal';

type EntryTable = 'ownedBook' | 'wantedBook';

const LISTS = { ownedBook: 'owned', wantedBook: 'wanted' } as const;

export class KyselyCollectionRepository extends CollectionRepository {
  constructor(
    private readonly uow: KyselyUnitOfWork<Database>,
    private readonly journal: EntryJournal,
  ) {
    super();
  }

  findByBook(userId: UserId, book: BookReference): Promise<MatchingEntries> {
    return this.findMatching(userId, isSameBookAs(book));
  }

  findPending(userId: UserId): Promise<MatchingEntries> {
    return this.findMatching(userId, sql<boolean>`book_id is null`);
  }

  async apply(
    userId: UserId,
    { entry, hasChanged, ownedBooksToRemove, wantedBooksToRemove }: CollectionChange,
  ): Promise<Uuid> {
    return this.uow.run(async () => {
      const table = entry instanceof OwnedBook ? 'ownedBook' : 'wantedBook';
      const id = hasChanged ? await this.save(table, userId, entry) : entry.id;

      for (const { id } of ownedBooksToRemove) {
        await this.remove('ownedBook', userId, id);
      }
      for (const { id } of wantedBooksToRemove) {
        await this.remove('wantedBook', userId, id);
      }

      return id;
    });
  }

  removeOwnedBook(userId: UserId, id: Uuid): Promise<void> {
    return this.remove('ownedBook', userId, id);
  }

  removeWantedBook(userId: UserId, id: Uuid): Promise<void> {
    return this.remove('wantedBook', userId, id);
  }

  private async findMatching(
    userId: UserId,
    condition: RawBuilder<boolean>,
  ): Promise<MatchingEntries> {
    const ownedBooks = await this.findEntries('ownedBook', userId, condition);
    const wantedBooks = await this.findEntries('wantedBook', userId, condition);
    const formats = await this.findFormats(ownedBooks.map(({ id }) => id));

    return {
      ownedBooks: ownedBooks.map(
        ({ id, reference }) =>
          new OwnedBook(id, reference, undefined, formats.get(id.toPrimitives())),
      ),
      wantedBooks: wantedBooks.map(({ id, reference }) => new WantedBook(id, reference)),
    };
  }

  private async findEntries(table: EntryTable, userId: UserId, condition: RawBuilder<boolean>) {
    const rows = await this.uow.db
      .selectFrom(table)
      .select(['id', 'bookId', 'isbn'])
      .where('userId', '=', userId.toPrimitives())
      .where(condition)
      .orderBy('createdAt')
      .orderBy('id')
      .execute();

    return rows.map(({ id, bookId, isbn }) => ({
      id: Uuid.fromString(id),
      reference: BookReference.fromPrimitives({ bookId, isbn }),
    }));
  }

  private async findFormats(ids: readonly Uuid[]): Promise<Map<string, Formats>> {
    if (ids.length === 0) {
      return new Map();
    }

    const rows = await this.uow.db
      .selectFrom('ownedBook')
      .select(['id', 'formats'])
      .where(
        'id',
        'in',
        ids.map(id => id.toPrimitives()),
      )
      .execute();

    return new Map(rows.map(({ id, formats }) => [id, Formats.fromPrimitives(formats)]));
  }

  private async save(
    table: EntryTable,
    userId: UserId,
    entry: OwnedBook | WantedBook,
  ): Promise<Uuid> {
    const { id, reference, label } = entry;
    const { bookId, isbn } = reference.toPrimitives();
    const formats = entry instanceof OwnedBook ? entry.formats.toPrimitives() : undefined;
    const saved = await this.uow.db
      .insertInto(table)
      .values({
        id: id.toPrimitives(),
        userId: userId.toPrimitives(),
        bookId: bookId ?? null,
        isbn: isbn ?? null,
        labelTitle: label?.title,
        labelCoverUrl: label?.coverUrl,
        ...(formats && { formats }),
      })
      .onConflict(conflict =>
        (isbn
          ? conflict.columns(['userId', 'isbn']).where('isbn', 'is not', null)
          : conflict.columns(['userId', 'bookId']).where('isbn', 'is', null)
        ).doUpdateSet({
          bookId: sql`coalesce(excluded.book_id, ${sql.ref(`${table}.bookId`)})`,
          ...(formats && { formats: sql`excluded.formats` }),
        }),
      )
      .returning('id')
      .executeTakeFirstOrThrow();
    this.journal.touch(userId.toPrimitives(), LISTS[table], { bookId, isbn });

    return Uuid.fromString(saved.id);
  }

  private async remove(table: EntryTable, userId: UserId, id: Uuid): Promise<void> {
    await this.uow.run(async () => {
      const removed = await this.uow.db
        .deleteFrom(table)
        .where('id', '=', id.toPrimitives())
        .where('userId', '=', userId.toPrimitives())
        .returning(['bookId', 'isbn'])
        .execute();

      for (const reference of removed) {
        this.journal.touch(userId.toPrimitives(), LISTS[table], reference);
      }
    });
  }
}

function isSameBookAs(book: BookReference): RawBuilder<boolean> {
  const { bookId, isbn } = book.toPrimitives();

  return sql<boolean>`(book_id = ${bookId ?? null}::uuid or isbn = ${isbn ?? null}::text)`;
}
