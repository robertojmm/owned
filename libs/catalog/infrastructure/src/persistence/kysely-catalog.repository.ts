import {
  type BookMatch,
  type BookSource,
  type CatalogEntry,
  CatalogRepository,
} from '@owned/catalog-application';
import { Book, Edition } from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';
import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { BookId, type Isbn } from '@owned/shared-kernel';

export class KyselyCatalogRepository extends CatalogRepository {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async findByIsbn(isbn: Isbn): Promise<Nullish<CatalogEntry>> {
    const row = await this.uow.db
      .selectFrom('edition')
      .innerJoin('book', 'book.id', 'edition.bookId')
      .select([
        'edition.bookId',
        'edition.title',
        'edition.subtitle',
        'edition.publisher',
        'edition.publishedYear',
        'edition.language',
        'edition.coverUrl',
        'book.title as bookTitle',
        'book.authors',
      ])
      .where('edition.isbn', '=', isbn.toPrimitives())
      .executeTakeFirst();

    if (!row) {
      return undefined;
    }

    const bookId = BookId.fromString(row.bookId);

    return {
      book: new Book(bookId, { title: row.bookTitle, authors: row.authors }),
      edition: new Edition(isbn, bookId, {
        title: row.title,
        subtitle: row.subtitle ?? undefined,
        publisher: row.publisher ?? undefined,
        publishedYear: row.publishedYear ?? undefined,
        language: row.language ?? undefined,
        coverUrl: row.coverUrl ?? undefined,
      }),
    };
  }

  async findOrAdd(isbn: Isbn, match: BookMatch): Promise<CatalogEntry> {
    const bookId = await this.findOrAddBook(match);

    await this.addEdition(new Edition(isbn, bookId, match.edition));

    const entry = await this.findByIsbn(isbn);

    if (!entry) {
      throw new Error(`Edition missing right after adding it: '${isbn.toPrimitives()}'`);
    }

    return entry;
  }

  private async findOrAddBook({ book: { source, ...details } }: BookMatch): Promise<BookId> {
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

  private async addEdition(edition: Edition): Promise<void> {
    await this.uow.db
      .insertInto('edition')
      .values({
        isbn: edition.isbn.toPrimitives(),
        bookId: edition.bookId.toPrimitives(),
        title: edition.title,
        subtitle: edition.subtitle ?? null,
        publisher: edition.publisher ?? null,
        publishedYear: edition.publishedYear ?? null,
        language: edition.language ?? null,
        coverUrl: edition.coverUrl ?? null,
      })
      .onConflict(conflict => conflict.column('isbn').doNothing())
      .execute();
  }
}
