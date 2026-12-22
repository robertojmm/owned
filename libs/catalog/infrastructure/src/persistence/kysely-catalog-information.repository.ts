import { CatalogInformationRepository, type Fetched } from '@owned/catalog-application';
import {
  type BookFormat,
  type BookInformation,
  type EditionInformation,
  isBookFormat,
} from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';
import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import type { BookId, Isbn } from '@owned/shared-kernel';

export class KyselyCatalogInformationRepository extends CatalogInformationRepository {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async findBook(bookId: BookId): Promise<Nullish<Fetched<BookInformation>>> {
    const row = await this.uow.db
      .selectFrom('bookInformation')
      .selectAll()
      .where('bookId', '=', bookId.toPrimitives())
      .executeTakeFirst();

    return (
      row && {
        information: {
          description: row.description ?? undefined,
          firstPublishedYear: row.firstPublishedYear ?? undefined,
        },
        fetchedAt: row.fetchedAt,
      }
    );
  }

  async saveBook(bookId: BookId, information: BookInformation, fetchedAt: Date): Promise<void> {
    const values = {
      description: information.description ?? null,
      firstPublishedYear: information.firstPublishedYear ?? null,
      fetchedAt,
    };

    await this.uow.db
      .insertInto('bookInformation')
      .values({ bookId: bookId.toPrimitives(), ...values })
      .onConflict(conflict => conflict.column('bookId').doUpdateSet(values))
      .execute();
  }

  async findEdition(isbn: Isbn): Promise<Nullish<Fetched<EditionInformation>>> {
    const row = await this.uow.db
      .selectFrom('editionInformation')
      .selectAll()
      .where('isbn', '=', isbn.toPrimitives())
      .executeTakeFirst();

    return (
      row && {
        information: {
          description: row.description ?? undefined,
          pageCount: row.pageCount ?? undefined,
          format: isBookFormat(row.format ?? undefined) ? (row.format as BookFormat) : undefined,
          series: row.series ?? undefined,
        },
        fetchedAt: row.fetchedAt,
      }
    );
  }

  async saveEdition(isbn: Isbn, information: EditionInformation, fetchedAt: Date): Promise<void> {
    const values = {
      description: information.description ?? null,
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
  }
}
