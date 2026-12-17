import { CollectionRepository } from '@owned/collection-application';
import {
  BookReference,
  type MatchingEntries,
  OwnedBook,
  WantedBook,
} from '@owned/collection-domain';
import type { Database } from '@owned/database';
import { Uuid } from '@owned/domain-driven-design-domain';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { type BookId, Isbn, type UserId } from '@owned/shared-kernel';

type EntryTable = 'ownedBook' | 'wantedBook';

export class KyselyCollectionRepository extends CollectionRepository {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async findByBook(userId: UserId, bookId: BookId): Promise<MatchingEntries> {
    const ownedBooks = await this.findEntries('ownedBook', userId, bookId);
    const wantedBooks = await this.findEntries('wantedBook', userId, bookId);

    return {
      ownedBooks: ownedBooks.map(({ id, reference }) => new OwnedBook(id, reference)),
      wantedBooks: wantedBooks.map(({ id, reference }) => new WantedBook(id, reference)),
    };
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

  private async findEntries(table: EntryTable, userId: UserId, bookId: BookId) {
    const rows = await this.uow.db
      .selectFrom(table)
      .select(['id', 'isbn'])
      .where('userId', '=', userId.toPrimitives())
      .where('bookId', '=', bookId.toPrimitives())
      .orderBy('createdAt')
      .orderBy('id')
      .execute();

    return rows.map(({ id, isbn }) => ({
      id: Uuid.fromString(id),
      reference: new BookReference({ bookId, isbn: isbn ? Isbn.fromString(isbn) : undefined }),
    }));
  }

  private async add(
    table: EntryTable,
    userId: UserId,
    { id, reference }: OwnedBook | WantedBook,
  ): Promise<void> {
    const { bookId, isbn } = reference.toPrimitives();

    if (!bookId) {
      throw new Error(`Book not identified: '${isbn}'`);
    }

    await this.uow.db
      .insertInto(table)
      .values({
        id: id.toPrimitives(),
        userId: userId.toPrimitives(),
        bookId,
        isbn: isbn ?? null,
      })
      .onConflict(conflict => conflict.column('id').doNothing())
      .execute();
  }

  private async remove(table: EntryTable, userId: UserId, id: Uuid): Promise<void> {
    await this.uow.db
      .deleteFrom(table)
      .where('id', '=', id.toPrimitives())
      .where('userId', '=', userId.toPrimitives())
      .execute();
  }
}
