import { type RawBuilder, sql } from 'kysely';

import { CollectionRepository } from '@owned/collection-application';
import {
  BookReference,
  type CollectionChange,
  type MatchingEntries,
  OwnedBook,
  WantedBook,
} from '@owned/collection-domain';
import type { Database } from '@owned/database';
import { Uuid } from '@owned/domain-driven-design-domain';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { BookId, Isbn, type UserId } from '@owned/shared-kernel';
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
    { entry, isNew, ownedBooksToRemove, wantedBooksToRemove }: CollectionChange,
  ): Promise<void> {
    await this.uow.run(async () => {
      if (isNew) {
        await this.add(entry instanceof OwnedBook ? 'ownedBook' : 'wantedBook', userId, entry);
      }
      for (const { id } of ownedBooksToRemove) {
        await this.remove('ownedBook', userId, id);
      }
      for (const { id } of wantedBooksToRemove) {
        await this.remove('wantedBook', userId, id);
      }
    });
  }

  addOwnedBook(userId: UserId, book: OwnedBook): Promise<void> {
    return this.add('ownedBook', userId, book);
  }

  addWantedBook(userId: UserId, book: WantedBook): Promise<void> {
    return this.add('wantedBook', userId, book);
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

    return {
      ownedBooks: ownedBooks.map(({ id, reference }) => new OwnedBook(id, reference)),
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
      reference: new BookReference({
        bookId: bookId ? BookId.fromString(bookId) : undefined,
        isbn: isbn ? Isbn.fromString(isbn) : undefined,
      }),
    }));
  }

  private async add(
    table: EntryTable,
    userId: UserId,
    { id, reference, label }: OwnedBook | WantedBook,
  ): Promise<void> {
    const { bookId, isbn } = reference.toPrimitives();

    await this.uow.run(async () => {
      await this.uow.db
        .insertInto(table)
        .values({
          id: id.toPrimitives(),
          userId: userId.toPrimitives(),
          bookId: bookId ?? null,
          isbn: isbn ?? null,
          labelTitle: label?.title,
          labelCoverUrl: label?.coverUrl,
        })
        .onConflict(conflict => conflict.column('id').doNothing())
        .execute();
      this.journal.touch(userId.toPrimitives(), LISTS[table], { bookId, isbn });
    });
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
