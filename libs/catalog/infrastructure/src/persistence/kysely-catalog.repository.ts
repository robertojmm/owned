import {
  type BookMatch,
  type BookSource,
  type CatalogEntry,
  CatalogRepository,
  type FoundBook,
  type SourceState,
} from '@owned/catalog-application';
import { Book, Edition } from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';
import type { Database, EditionTuple } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { BookId, Isbn } from '@owned/shared-kernel';

const EDITION_COLUMNS = [
  'edition.isbn',
  'edition.bookId',
  'edition.title',
  'edition.subtitle',
  'edition.publisher',
  'edition.publishedYear',
  'edition.language',
  'edition.coverUrl',
] as const;

export class KyselyCatalogRepository extends CatalogRepository {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async findByIsbn(isbn: Isbn): Promise<Nullish<CatalogEntry>> {
    const row = await this.uow.db
      .selectFrom('edition')
      .innerJoin('book', 'book.id', 'edition.bookId')
      .select([...EDITION_COLUMNS, 'book.title as bookTitle', 'book.authors'])
      .where('edition.isbn', '=', isbn.toPrimitives())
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

  async findBook(id: BookId): Promise<Nullish<Book>> {
    const row = await this.uow.db
      .selectFrom('book')
      .select(['title', 'authors'])
      .where('id', '=', id.toPrimitives())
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

  async findOrAddBook(found: FoundBook): Promise<Book> {
    const id = await this.findOrAddBookId(found);
    const book = await this.findBook(id);

    if (!book) {
      throw new Error(`Book missing right after adding it: '${id.toPrimitives()}'`);
    }

    return book;
  }

  async findEditions(bookId: BookId): Promise<Edition[]> {
    const rows = await this.uow.db
      .selectFrom('edition')
      .select(EDITION_COLUMNS)
      .where('bookId', '=', bookId.toPrimitives())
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
    await this.uow.db
      .updateTable('bookSource')
      .set({ editionsFetchedAt: fetchedAt })
      .where('provider', '=', source.provider)
      .where('providerBookId', '=', source.bookId)
      .execute();
  }

  private async findOrAddBookId({ source, ...details }: FoundBook): Promise<BookId> {
    const book = new Book(BookId.generate(), details);

    if (!(await this.claimSource(source, book.id))) {
      return this.findBookIdBySource(source);
    }

    await this.uow.db
      .insertInto('book')
      .values({ id: book.id.toPrimitives(), title: book.title, authors: [...book.authors] })
      .execute();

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

  private async insertEditions(editions: readonly Edition[]): Promise<void> {
    if (editions.length === 0) {
      return;
    }

    await this.uow.db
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
        })),
      )
      .onConflict(conflict => conflict.column('isbn').doNothing())
      .execute();
  }
}

function toEdition(row: Omit<EditionTuple, 'createdAt'>): Edition {
  return new Edition(Isbn.fromString(row.isbn), BookId.fromString(row.bookId), {
    title: row.title,
    subtitle: row.subtitle ?? undefined,
    publisher: row.publisher ?? undefined,
    publishedYear: row.publishedYear ?? undefined,
    language: row.language ?? undefined,
    coverUrl: row.coverUrl ?? undefined,
  });
}
