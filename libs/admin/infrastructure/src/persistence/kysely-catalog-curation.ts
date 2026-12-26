import { sql } from 'kysely';

import {
  AlreadyInCommonCatalogException,
  type BookCorrection,
  type CatalogBookDetail,
  type CatalogBookRow,
  CatalogCuration,
  type CommonEdition,
  type CoverChoices,
  type CoverFilter,
  type CuratedEdition,
  type EditionCorrection,
  type MergeOutcome,
  type Page,
  type PageRequest,
  type SharingFixes,
} from '@owned/admin-application';
import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import type { EntryJournal, ReadingJournal } from '@owned/sync-journal';

const LISTS = { ownedBook: 'owned', wantedBook: 'wanted' } as const;
const TABLES = ['ownedBook', 'wantedBook'] as const;

interface BookRow {
  bookId: string;
  title: string;
  authors: string[];
  isFromOpenLibrary: boolean;
  editionCount: string | number;
  ownerCount: string | number;
  wisherCount: string | number;
  readerCount: string | number;
  total?: string | number;
}

const OWN_COVER = sql<string | null>`
  case
    when e.cover_chosen_at is null then case when not e.is_cover_borrowed then e.cover_url end
    when not e.is_automatic_cover_borrowed then e.automatic_cover_url
  end
`;

const COVER_FILTERS: Record<CoverFilter, ReturnType<typeof sql>> = {
  missing: sql`e.cover_url is null`,
  borrowed: sql`e.is_cover_borrowed and e.cover_chosen_at is null`,
  chosen: sql`e.cover_chosen_at is not null`,
};

function likePattern(search: string): string {
  return `%${search.replace(/[\\%_]/g, character => `\\${character}`)}%`;
}

const BOOK_COLUMNS = sql`
  b.id as book_id, b.title, b.authors,
  exists (select from book_source s where s.book_id = b.id) as is_from_open_library,
  (select count(*) from edition e where e.book_id = b.id) as edition_count,
  (select count(distinct o.user_id) from owned_book o where o.book_id = b.id) as owner_count,
  (select count(distinct w.user_id) from wanted_book w where w.book_id = b.id) as wisher_count,
  (select count(distinct r.user_id) from reading r where r.book_id = b.id and r.is_finished)
    as reader_count
`;

function toBook({ total: _total, ...row }: BookRow): CatalogBookRow {
  return {
    ...row,
    editionCount: Number(row.editionCount),
    ownerCount: Number(row.ownerCount),
    wisherCount: Number(row.wisherCount),
    readerCount: Number(row.readerCount),
  };
}

export class KyselyCatalogCuration extends CatalogCuration {
  constructor(
    private readonly uow: KyselyUnitOfWork<Database>,
    private readonly entries: EntryJournal,
    private readonly readings: ReadingJournal,
  ) {
    super();
  }

  async search(
    search: string,
    cover: CoverFilter | undefined,
    { offset, limit }: PageRequest,
  ): Promise<Page<CatalogBookRow>> {
    const matches = search
      ? sql`and (lower(b.title) like ${likePattern(search)}
          or exists (select from unnest(b.authors) author where lower(author) like ${likePattern(search)}))`
      : sql``;
    const covered = cover
      ? sql`and exists (select from edition e where e.book_id = b.id and e.owner_id is null and ${COVER_FILTERS[cover]})`
      : sql``;
    const order = search
      ? sql`lower(b.title), b.created_at desc, b.id`
      : sql`b.created_at desc, b.id`;
    const { rows } = await sql<BookRow>`
      select ${BOOK_COLUMNS}, count(*) over () as total
      from book b
      where b.owner_id is null ${matches} ${covered}
      order by ${order}
      offset ${offset} limit ${limit}
    `.execute(this.uow.db);

    return { total: Number(rows[0]?.total ?? 0), rows: rows.map(toBook) };
  }

  async find(bookId: string): Promise<CatalogBookDetail | undefined> {
    return this.detailOf(bookId, null);
  }

  async findPrivate(bookId: string, ownerId: string): Promise<CatalogBookDetail | undefined> {
    return this.detailOf(bookId, ownerId);
  }

  async findCommonEditions(isbns: string[]): Promise<CommonEdition[]> {
    if (isbns.length === 0) {
      return [];
    }

    const rows = await this.uow.db
      .selectFrom('edition')
      .innerJoin('book', 'book.id', 'edition.bookId')
      .select(['edition.isbn', 'book.id as bookId', 'book.title as bookTitle'])
      .where('edition.isbn', 'in', isbns)
      .where('edition.ownerId', 'is', null)
      .where('book.ownerId', 'is', null)
      .orderBy('edition.isbn')
      .execute();

    return rows;
  }

  async share(bookId: string, ownerId: string, { book, editions }: SharingFixes): Promise<void> {
    try {
      await this.uow.run(async () => {
        const db = this.uow.db;

        await sql`
          update edition set owner_id = null where book_id = ${bookId} and owner_id = ${ownerId}
        `.execute(db);
        await sql`
          update book set owner_id = null where id = ${bookId} and owner_id = ${ownerId}
        `.execute(db);

        if (book) {
          await this.correctBook(bookId, book);
        }

        for (const { isbn, ...correction } of editions) {
          await db
            .updateTable('edition')
            .set(correction)
            .where('isbn', '=', isbn)
            .where('bookId', '=', bookId)
            .where('ownerId', 'is', null)
            .execute();
        }
      });
    } catch (error) {
      if ((error as { code?: string }).code === '23505') {
        throw new AlreadyInCommonCatalogException(editions.map(({ isbn }) => isbn));
      }
      throw error;
    }
  }

  private async detailOf(
    bookId: string,
    ownerId: string | null,
  ): Promise<CatalogBookDetail | undefined> {
    const owned = ownerId === null ? sql`is null` : sql`= ${ownerId}`;
    const { rows } = await sql<BookRow>`
      select ${BOOK_COLUMNS} from book b where b.id = ${bookId} and b.owner_id ${owned}
    `.execute(this.uow.db);
    const book = rows[0];

    if (!book) {
      return undefined;
    }

    const editions = await this.uow.db
      .selectFrom('edition')
      .select(({ selectFrom }) => [
        'edition.isbn',
        'edition.title',
        'edition.subtitle',
        'edition.publisher',
        'edition.publishedYear',
        'edition.language',
        'edition.coverUrl',
        'edition.isCoverBorrowed',
        sql<boolean>`edition.cover_chosen_at is not null`.as('isCoverChosen'),
        selectFrom('ownedBook')
          .select(({ fn }) => fn.count<string>('ownedBook.userId').distinct().as('count'))
          .whereRef('ownedBook.isbn', '=', 'edition.isbn')
          .as('ownerCount'),
      ])
      .where('edition.bookId', '=', bookId)
      .where('edition.ownerId', ownerId === null ? 'is' : '=', ownerId)
      .orderBy('edition.publishedYear', sql`desc nulls last`)
      .orderBy('edition.isbn')
      .execute();

    return {
      ...toBook(book),
      editions: editions.map(edition => ({
        ...edition,
        ownerCount: Number(edition.ownerCount ?? 0),
      })),
    };
  }

  async findEdition(isbn: string): Promise<CuratedEdition | undefined> {
    const row = await this.uow.db
      .selectFrom('edition')
      .innerJoin('book', 'book.id', 'edition.bookId')
      .select(['edition.isbn', 'book.id as bookId', 'book.title'])
      .where('edition.isbn', '=', isbn)
      .where('edition.ownerId', 'is', null)
      .where('book.ownerId', 'is', null)
      .executeTakeFirst();

    return row && { isbn: row.isbn, bookId: row.bookId, bookTitle: row.title };
  }

  async findCoverChoices(isbn: string): Promise<CoverChoices | undefined> {
    const edition = await this.uow.db
      .selectFrom('edition')
      .innerJoin('book', 'book.id', 'edition.bookId')
      .select([
        'edition.bookId',
        'edition.language',
        'edition.coverUrl',
        sql<boolean>`edition.cover_chosen_at is not null`.as('isCoverChosen'),
      ])
      .where('edition.isbn', '=', isbn)
      .where('edition.ownerId', 'is', null)
      .where('book.ownerId', 'is', null)
      .executeTakeFirst();

    if (!edition) {
      return undefined;
    }

    const { rows } = await sql<{
      isbn: string;
      title: string;
      publisher: string | null;
      publishedYear: number | null;
      language: string | null;
      coverUrl: string;
    }>`
      select * from (
        select e.isbn, e.title, e.publisher, e.published_year, e.language, ${OWN_COVER} as cover_url
        from edition e
        where e.book_id = ${edition.bookId} and e.owner_id is null and e.isbn <> ${isbn}
      ) lender
      where lender.cover_url is not null
    `.execute(this.uow.db);

    return {
      isbn,
      language: edition.language,
      coverUrl: edition.coverUrl,
      isCoverChosen: edition.isCoverChosen,
      lenders: rows,
    };
  }

  async chooseCover(isbn: string, coverUrl: string, chosenAt: Date): Promise<void> {
    await sql`
      update edition set
        automatic_cover_url = case when cover_chosen_at is null then cover_url else automatic_cover_url end,
        is_automatic_cover_borrowed = case
          when cover_chosen_at is null then is_cover_borrowed
          else is_automatic_cover_borrowed
        end,
        cover_url = ${coverUrl},
        is_cover_borrowed = true,
        cover_chosen_at = ${chosenAt}
      where isbn = ${isbn} and owner_id is null
    `.execute(this.uow.db);
  }

  async restoreCover(isbn: string): Promise<boolean> {
    const restored = await this.uow.db
      .updateTable('edition')
      .set(({ ref }) => ({
        coverUrl: ref('automaticCoverUrl'),
        isCoverBorrowed: ref('isAutomaticCoverBorrowed'),
        automaticCoverUrl: null,
        isAutomaticCoverBorrowed: false,
        coverChosenAt: null,
      }))
      .where('isbn', '=', isbn)
      .where('ownerId', 'is', null)
      .where('coverChosenAt', 'is not', null)
      .executeTakeFirst();

    return restored.numUpdatedRows > 0n;
  }

  async correctBook(bookId: string, { title, authors }: BookCorrection): Promise<void> {
    await this.uow.db
      .updateTable('book')
      .set({ title, authors })
      .where('id', '=', bookId)
      .where('ownerId', 'is', null)
      .execute();
  }

  async correctEdition(isbn: string, correction: EditionCorrection): Promise<void> {
    await this.uow.db
      .updateTable('edition')
      .set(correction)
      .where('isbn', '=', isbn)
      .where('ownerId', 'is', null)
      .execute();
  }

  async merge(keptBookId: string, goneBookId: string): Promise<MergeOutcome> {
    return this.uow.run(async () => {
      const db = this.uow.db;
      const books = [keptBookId, goneBookId];
      const before = await this.findEntries(books);
      const readers = await this.findReadingUsers(books);
      const goneReaders = await this.findReadingUsers([goneBookId]);
      const ownersOf = (bookId: string) =>
        db.selectFrom('ownedBook').select('userId').where('bookId', '=', bookId);

      await db
        .deleteFrom('wantedBook')
        .where('bookId', '=', goneBookId)
        .where('userId', 'in', ownersOf(keptBookId))
        .execute();
      await db
        .deleteFrom('wantedBook')
        .where('bookId', '=', keptBookId)
        .where('userId', 'in', ownersOf(goneBookId))
        .execute();

      for (const table of TABLES) {
        await db
          .deleteFrom(table)
          .where('bookId', '=', goneBookId)
          .where('isbn', 'is', null)
          .where(
            'userId',
            'in',
            db
              .selectFrom(table)
              .select('userId')
              .where('bookId', '=', keptBookId)
              .where('isbn', 'is', null),
          )
          .execute();
      }

      const { rows } = await sql<{ editionCount: string | number }>`
        with moved_editions as (
          update edition set book_id = ${keptBookId} where book_id = ${goneBookId} returning isbn
        ), moved_owned as (
          update owned_book set book_id = ${keptBookId} where book_id = ${goneBookId}
        ), moved_wanted as (
          update wanted_book set book_id = ${keptBookId} where book_id = ${goneBookId}
        )
        select count(*) as edition_count from moved_editions
      `.execute(db);
      const editionCount = rows[0]?.editionCount ?? 0;
      await db
        .updateTable('bookSource')
        .set({ bookId: keptBookId })
        .where('bookId', '=', goneBookId)
        .execute();
      await db
        .deleteFrom('bookInformation')
        .where('bookId', '=', goneBookId)
        .where(({ exists, selectFrom }) =>
          exists(
            selectFrom('bookInformation as kept')
              .select('kept.bookId')
              .where('kept.bookId', '=', keptBookId),
          ),
        )
        .execute();
      await db
        .updateTable('bookInformation')
        .set({ bookId: keptBookId })
        .where('bookId', '=', goneBookId)
        .execute();

      await sql`
        delete from rating gone using rating kept
        where gone.book_id = ${goneBookId} and kept.book_id = ${keptBookId}
          and gone.user_id = kept.user_id and kept.created_at >= gone.created_at
      `.execute(db);
      await db
        .deleteFrom('rating')
        .where('bookId', '=', keptBookId)
        .where(
          'userId',
          'in',
          db.selectFrom('rating').select('userId').where('bookId', '=', goneBookId),
        )
        .execute();
      await db
        .updateTable('rating')
        .set({ bookId: keptBookId })
        .where('bookId', '=', goneBookId)
        .execute();

      await db
        .deleteFrom('review')
        .where('bookId', '=', goneBookId)
        .where(
          'userId',
          'in',
          db.selectFrom('review').select('userId').where('bookId', '=', keptBookId),
        )
        .execute();
      await db
        .updateTable('review')
        .set({ bookId: keptBookId })
        .where('bookId', '=', goneBookId)
        .execute();
      await db
        .updateTable('reading')
        .set({ bookId: keptBookId })
        .where('bookId', '=', goneBookId)
        .execute();

      await db.deleteFrom('book').where('id', '=', goneBookId).execute();

      const after = await this.findEntries([keptBookId]);

      for (const { table, userId, bookId, isbn } of [...before, ...after]) {
        this.entries.touch(userId, LISTS[table], { bookId, isbn });
        this.entries.touch(userId, LISTS[table], { bookId: keptBookId, isbn });
      }
      for (const userId of readers) {
        this.readings.touch(userId, goneBookId);
        this.readings.touch(userId, keptBookId);
      }

      return {
        editionCount: Number(editionCount),
        readerCount: new Set([
          ...before.filter(({ bookId }) => bookId === goneBookId).map(({ userId }) => userId),
          ...goneReaders,
        ]).size,
      };
    });
  }

  private async findEntries(bookIds: string[]) {
    const found = [];

    for (const table of TABLES) {
      const rows = await this.uow.db
        .selectFrom(table)
        .select(['userId', 'bookId', 'isbn'])
        .where('bookId', 'in', bookIds)
        .execute();

      found.push(
        ...rows.map(row => ({
          table,
          userId: row.userId,
          bookId: row.bookId ?? undefined,
          isbn: row.isbn ?? undefined,
        })),
      );
    }

    return found;
  }

  private async findReadingUsers(bookIds: string[]): Promise<string[]> {
    const rows = await this.uow.db
      .selectFrom('reading')
      .select('userId')
      .where('bookId', 'in', bookIds)
      .union(this.uow.db.selectFrom('rating').select('userId').where('bookId', 'in', bookIds))
      .execute();

    return rows.map(({ userId }) => userId);
  }
}
