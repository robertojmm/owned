import { sql } from 'kysely';

import {
  type BookMatch,
  type BookSource,
  type CatalogEntry,
  CatalogRepository,
  EditionAlreadyKnownException,
  type FoundBook,
  type KeptManualBook,
  type KnownBook,
  type ManualBook,
  type SourceState,
} from '@owned/catalog-application';
import { Book, Edition } from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';
import type { Database, EditionTuple } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { BookId, Isbn, UserId } from '@owned/shared-kernel';

const MAX_MANUAL_BOOKS = 20;
const DIACRITICS = /[\u0300-\u036f]/gu;

const EDITION_COLUMNS = [
  'edition.isbn',
  'edition.bookId',
  'edition.title',
  'edition.subtitle',
  'edition.publisher',
  'edition.publishedYear',
  'edition.language',
  'edition.coverUrl',
  'edition.isCoverBorrowed',
] as const;

export class KyselyCatalogRepository extends CatalogRepository {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async findByIsbn(isbn: Isbn, userId?: UserId): Promise<Nullish<CatalogEntry>> {
    const row = await this.uow.db
      .selectFrom('edition')
      .innerJoin('book', 'book.id', 'edition.bookId')
      .select([...EDITION_COLUMNS, 'book.title as bookTitle', 'book.authors'])
      .where('edition.isbn', '=', isbn.toPrimitives())
      .where(isVisible('edition.ownerId', userId))
      .orderBy('edition.ownerId', order => order.asc().nullsLast())
      .executeTakeFirst();

    return (
      row && {
        book: new Book(BookId.fromString(row.bookId), {
          title: row.bookTitle,
          authors: row.authors,
        }),
        edition: toEdition(row),
      }
    );
  }

  async findOrAdd(isbn: Isbn, match: BookMatch): Promise<CatalogEntry> {
    const bookId = await this.findOrAddBookId(match.book);

    await this.insertEditions([new Edition(isbn, bookId, match.edition)]);

    const entry = await this.findByIsbn(isbn);

    if (!entry) {
      throw new Error(`Edition missing right after adding it: '${isbn.toPrimitives()}'`);
    }

    return entry;
  }

  async findBook(id: BookId, userId?: UserId): Promise<Nullish<Book>> {
    const row = await this.uow.db
      .selectFrom('book')
      .select(['title', 'authors'])
      .where('id', '=', id.toPrimitives())
      .where(isVisible('ownerId', userId))
      .executeTakeFirst();

    return row && new Book(id, row);
  }

  async findBookBySource(source: BookSource): Promise<Nullish<Book>> {
    const row = await this.uow.db
      .selectFrom('bookSource')
      .innerJoin('book', 'book.id', 'bookSource.bookId')
      .select(['book.id', 'book.title', 'book.authors'])
      .where('bookSource.provider', '=', source.provider)
      .where('bookSource.providerBookId', '=', source.bookId)
      .executeTakeFirst();

    return row && new Book(BookId.fromString(row.id), row);
  }

  async findKnownBooks(sources: readonly BookSource[]): Promise<KnownBook[]> {
    if (sources.length === 0) {
      return [];
    }

    const rows = await this.uow.db
      .selectFrom('bookSource')
      .select(['bookId', 'provider', 'providerBookId'])
      .where(({ and, eb, or }) =>
        or(
          sources.map(({ provider, bookId }) =>
            and([eb('provider', '=', provider), eb('providerBookId', '=', bookId)]),
          ),
        ),
      )
      .execute();

    return rows.map(({ bookId, provider, providerBookId }) => ({
      id: BookId.fromString(bookId),
      source: { provider, bookId: providerBookId },
    }));
  }

  async findOrAddBook(found: FoundBook): Promise<Book> {
    const id = await this.findOrAddBookId(found);
    const book = await this.findBook(id);

    if (!book) {
      throw new Error(`Book missing right after adding it: '${id.toPrimitives()}'`);
    }

    return book;
  }

  async findEditions(bookId: BookId, userId: UserId): Promise<Edition[]> {
    const rows = await this.uow.db
      .selectFrom('edition')
      .select(EDITION_COLUMNS)
      .where('bookId', '=', bookId.toPrimitives())
      .where(isVisible('edition.ownerId', userId))
      .execute();

    return rows.map(toEdition);
  }

  async findSources(bookId: BookId): Promise<SourceState[]> {
    const rows = await this.uow.db
      .selectFrom('bookSource')
      .select(['provider', 'providerBookId', 'editionsFetchedAt'])
      .where('bookId', '=', bookId.toPrimitives())
      .execute();

    return rows.map(row => ({
      source: { provider: row.provider, bookId: row.providerBookId },
      editionsFetchedAt: row.editionsFetchedAt ?? undefined,
    }));
  }

  async addEditions(source: BookSource, editions: Edition[], fetchedAt: Date): Promise<void> {
    await this.insertEditions(editions);
    await this.updateBorrowedCovers(editions);
    await this.uow.db
      .updateTable('bookSource')
      .set({ editionsFetchedAt: fetchedAt })
      .where('provider', '=', source.provider)
      .where('providerBookId', '=', source.bookId)
      .execute();
  }

  async addManualBook({ book, edition }: ManualBook, ownerId: Nullish<UserId>): Promise<void> {
    await this.insertBook(book, ownerId);
    await this.insertManualEdition(edition, ownerId);
  }

  async findManualBook(id: BookId): Promise<Nullish<KeptManualBook>> {
    const row = await this.uow.db
      .selectFrom('book')
      .leftJoin('bookSource', 'bookSource.bookId', 'book.id')
      .select(['book.title', 'book.authors', 'book.ownerId'])
      .where('book.id', '=', id.toPrimitives())
      .where('bookSource.bookId', 'is', null)
      .executeTakeFirst();

    return (
      row && {
        book: new Book(id, row),
        ownerId: row.ownerId ? UserId.fromString(row.ownerId) : undefined,
      }
    );
  }

  async replaceManualBook({ book, edition }: ManualBook, ownerId: Nullish<UserId>): Promise<void> {
    await this.uow.db
      .updateTable('book')
      .set({ title: book.title, authors: [...book.authors] })
      .where('id', '=', book.id.toPrimitives())
      .execute();
    await this.deleteEditions(book.id);
    await this.insertManualEdition(edition, ownerId);
  }

  async removeManualBook(id: BookId): Promise<void> {
    await this.deleteEditions(id);
    await this.uow.db.deleteFrom('book').where('id', '=', id.toPrimitives()).execute();
  }

  async searchManualBooks(text: string, userId: UserId): Promise<ManualBook[]> {
    const words = simplify(text).split(/\s+/).filter(Boolean);

    if (words.length === 0) {
      return [];
    }

    const rows = await this.uow.db
      .selectFrom('book')
      .leftJoin('edition', 'edition.bookId', 'book.id')
      .select(['book.id', 'book.title as bookTitle', 'book.authors', ...EDITION_COLUMNS])
      .where(isVisible('book.ownerId', userId))
      .where(({ not, exists, selectFrom }) =>
        not(
          exists(
            selectFrom('bookSource')
              .select('bookSource.bookId')
              .whereRef('bookSource.bookId', '=', 'book.id'),
          ),
        ),
      )
      .where(({ and }) =>
        and(
          words.map(
            word =>
              sql<boolean>`strpos(regexp_replace(normalize(lower(${sql.ref('book.title')} || ' ' || array_to_string(${sql.ref('book.authors')}, ' ')), NFD), '[\u0300-\u036f]', '', 'g'), ${word}) > 0`,
          ),
        ),
      )
      .orderBy('book.title')
      .orderBy('book.id')
      .limit(MAX_MANUAL_BOOKS)
      .execute();

    return rows.map(({ id, bookTitle, authors, isbn, bookId, title, ...details }) => ({
      book: new Book(BookId.fromString(id), { title: bookTitle, authors }),
      edition: isbn && bookId && title ? toEdition({ isbn, bookId, title, ...details }) : undefined,
    }));
  }

  private async findOrAddBookId({ source, ...details }: FoundBook): Promise<BookId> {
    const book = new Book(BookId.generate(), details);

    if (!(await this.claimSource(source, book.id))) {
      return this.findBookIdBySource(source);
    }

    await this.insertBook(book);

    return book.id;
  }

  private async claimSource(source: BookSource, bookId: BookId): Promise<boolean> {
    const claimed = await this.uow.db
      .insertInto('bookSource')
      .values({
        provider: source.provider,
        providerBookId: source.bookId,
        bookId: bookId.toPrimitives(),
      })
      .onConflict(conflict => conflict.columns(['provider', 'providerBookId']).doNothing())
      .returning('bookId')
      .executeTakeFirst();

    return claimed !== undefined;
  }

  private async findBookIdBySource(source: BookSource): Promise<BookId> {
    const { bookId } = await this.uow.db
      .selectFrom('bookSource')
      .select('bookId')
      .where('provider', '=', source.provider)
      .where('providerBookId', '=', source.bookId)
      .executeTakeFirstOrThrow();

    return BookId.fromString(bookId);
  }

  private async insertManualEdition(
    edition: Nullish<Edition>,
    ownerId: Nullish<UserId>,
  ): Promise<void> {
    if (edition && (await this.insertEditions([edition], ownerId)) === 0) {
      throw new EditionAlreadyKnownException(edition.isbn);
    }
  }

  private async deleteEditions(bookId: BookId): Promise<void> {
    await this.uow.db.deleteFrom('edition').where('bookId', '=', bookId.toPrimitives()).execute();
  }

  private async insertBook(book: Book, ownerId?: Nullish<UserId>): Promise<void> {
    await this.uow.db
      .insertInto('book')
      .values({
        id: book.id.toPrimitives(),
        title: book.title,
        authors: [...book.authors],
        ownerId: ownerId?.toPrimitives(),
      })
      .execute();
  }

  private async insertEditions(
    editions: readonly Edition[],
    ownerId?: Nullish<UserId>,
  ): Promise<number> {
    if (editions.length === 0) {
      return 0;
    }

    const inserted = await this.uow.db
      .insertInto('edition')
      .values(
        editions.map(edition => ({
          isbn: edition.isbn.toPrimitives(),
          bookId: edition.bookId.toPrimitives(),
          title: edition.title,
          subtitle: edition.subtitle ?? null,
          publisher: edition.publisher ?? null,
          publishedYear: edition.publishedYear ?? null,
          language: edition.language ?? null,
          coverUrl: edition.coverUrl ?? null,
          isCoverBorrowed: edition.isCoverBorrowed,
          ownerId: ownerId?.toPrimitives(),
        })),
      )
      .onConflict(conflict => conflict.doNothing())
      .returning('isbn')
      .execute();

    return inserted.length;
  }

  private async updateBorrowedCovers(editions: readonly Edition[]): Promise<void> {
    if (editions.length === 0) {
      return;
    }

    const found = sql.join(
      editions.map(
        edition =>
          sql`(${edition.isbn.toPrimitives()}, ${edition.coverUrl ?? null}::text, ${edition.isCoverBorrowed}::boolean)`,
      ),
    );

    await sql`
      update edition set cover_url = found.cover_url, is_cover_borrowed = found.is_cover_borrowed
      from (values ${found}) as found (isbn, cover_url, is_cover_borrowed)
      where edition.isbn = found.isbn
        and edition.owner_id is null
        and edition.cover_chosen_at is null
        and (edition.cover_url is null or edition.is_cover_borrowed)
        and edition.cover_url is distinct from found.cover_url
    `.execute(this.uow.db);
  }
}

function isVisible(column: 'ownerId' | 'book.ownerId' | 'edition.ownerId', userId?: UserId) {
  const ownerId = sql.ref(column);

  return userId
    ? sql<boolean>`(${ownerId} is null or ${ownerId} = ${userId.toPrimitives()})`
    : sql<boolean>`${ownerId} is null`;
}

function simplify(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(DIACRITICS, '');
}

function toEdition(
  row: Omit<
    EditionTuple,
    | 'createdAt'
    | 'ownerId'
    | 'isCoverBorrowed'
    | 'coverChosenAt'
    | 'automaticCoverUrl'
    | 'isAutomaticCoverBorrowed'
  > & {
    isCoverBorrowed: boolean | null;
  },
): Edition {
  return new Edition(Isbn.fromString(row.isbn), BookId.fromString(row.bookId), {
    title: row.title,
    subtitle: row.subtitle ?? undefined,
    publisher: row.publisher ?? undefined,
    publishedYear: row.publishedYear ?? undefined,
    language: row.language ?? undefined,
    coverUrl: row.coverUrl ?? undefined,
    isCoverBorrowed: row.isCoverBorrowed === true,
  });
}
