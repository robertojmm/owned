import { CatalogInformationRepository, type Fetched } from '@owned/catalog-application';
import {
  type BookDescription,
  type BookFormat,
  type BookInformation,
  type EditionInformation,
  isBookFormat,
  isDescriptionSource,
} from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';
import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import type { BookId, Isbn } from '@owned/shared-kernel';

type Owner = { bookId: string } | { isbn: string };

export class KyselyCatalogInformationRepository extends CatalogInformationRepository {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async findBook(bookId: BookId): Promise<Nullish<Fetched<BookInformation>>> {
    const owner = { bookId: bookId.toPrimitives() };
    const row = await this.uow.db
      .selectFrom('bookInformation')
      .selectAll()
      .where('bookId', '=', owner.bookId)
      .executeTakeFirst();

    return (
      row && {
        information: {
          firstPublishedYear: row.firstPublishedYear ?? undefined,
          descriptions: await this.findDescriptions(owner),
        },
        fetchedAt: row.fetchedAt,
      }
    );
  }

  async saveBook(bookId: BookId, information: BookInformation, fetchedAt: Date): Promise<void> {
    const values = { firstPublishedYear: information.firstPublishedYear ?? null, fetchedAt };

    await this.uow.db
      .insertInto('bookInformation')
      .values({ bookId: bookId.toPrimitives(), ...values })
      .onConflict(conflict => conflict.column('bookId').doUpdateSet(values))
      .execute();
    await this.saveDescriptions({ bookId: bookId.toPrimitives() }, information.descriptions);
  }

  async findEdition(isbn: Isbn): Promise<Nullish<Fetched<EditionInformation>>> {
    const owner = { isbn: isbn.toPrimitives() };
    const row = await this.uow.db
      .selectFrom('editionInformation')
      .selectAll()
      .where('isbn', '=', owner.isbn)
      .executeTakeFirst();

    return (
      row && {
        information: {
          pageCount: row.pageCount ?? undefined,
          format: isBookFormat(row.format ?? undefined) ? (row.format as BookFormat) : undefined,
          series: row.series ?? undefined,
          descriptions: await this.findDescriptions(owner),
        },
        fetchedAt: row.fetchedAt,
      }
    );
  }

  async saveEdition(isbn: Isbn, information: EditionInformation, fetchedAt: Date): Promise<void> {
    const values = {
      pageCount: information.pageCount ?? null,
      format: information.format ?? null,
      series: information.series ?? null,
      fetchedAt,
    };

    await this.uow.db
      .insertInto('editionInformation')
      .values({ isbn: isbn.toPrimitives(), ...values })
      .onConflict(conflict => conflict.column('isbn').doUpdateSet(values))
      .execute();
    await this.saveDescriptions({ isbn: isbn.toPrimitives() }, information.descriptions);
  }

  async expireEditions(isbns: readonly Isbn[]): Promise<number> {
    if (isbns.length === 0) {
      return 0;
    }

    const { numUpdatedRows } = await this.uow.db
      .updateTable('editionInformation')
      .set({ fetchedAt: new Date(0) })
      .where(
        'isbn',
        'in',
        isbns.map(isbn => isbn.toPrimitives()),
      )
      .executeTakeFirst();

    return Number(numUpdatedRows);
  }

  private async findDescriptions(owner: Owner): Promise<BookDescription[]> {
    const rows = await this.uow.db
      .selectFrom('bookDescription')
      .select(['source', 'language', 'text', 'url'])
      .where(where =>
        'bookId' in owner ? where('bookId', '=', owner.bookId) : where('isbn', '=', owner.isbn),
      )
      .orderBy('source')
      .orderBy('language')
      .execute();

    return rows.flatMap(({ source, language, text, url }) =>
      isDescriptionSource(source)
        ? [{ source, language: language ?? undefined, text, url: url ?? undefined }]
        : [],
    );
  }

  private async saveDescriptions(
    owner: Owner,
    descriptions: readonly BookDescription[],
  ): Promise<void> {
    await this.uow.db
      .deleteFrom('bookDescription')
      .where(where =>
        'bookId' in owner ? where('bookId', '=', owner.bookId) : where('isbn', '=', owner.isbn),
      )
      .execute();

    if (descriptions.length > 0) {
      await this.uow.db
        .insertInto('bookDescription')
        .values(
          descriptions.map(({ source, language, text, url }) => ({
            bookId: 'bookId' in owner ? owner.bookId : null,
            isbn: 'isbn' in owner ? owner.isbn : null,
            source,
            language: language ?? null,
            text,
            url: url ?? null,
          })),
        )
        .execute();
    }
  }
}
