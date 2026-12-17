import { Book, Edition } from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';
import { UnitOfWork } from '@owned/domain-driven-design-application';
import { BookId, type Isbn } from '@owned/shared-kernel';

import { type CatalogEntry, CatalogRepository } from '../ports/catalog.repository';
import { type BookMatch, MetadataProvider } from '../ports/metadata-provider';

export class FakeUnitOfWork extends UnitOfWork {
  isRunning = false;

  async run<Result>(work: () => Promise<Result>): Promise<Result> {
    this.isRunning = true;

    try {
      return await work();
    } finally {
      this.isRunning = false;
    }
  }
}

export class InMemoryCatalogRepository extends CatalogRepository {
  readonly entries = new Map<string, CatalogEntry>();

  async findByIsbn(isbn: Isbn): Promise<Nullish<CatalogEntry>> {
    return this.entries.get(isbn.toPrimitives());
  }

  async findOrAdd(isbn: Isbn, { book, edition }: BookMatch): Promise<CatalogEntry> {
    const bookId = BookId.generate();
    const entry = { book: new Book(bookId, book), edition: new Edition(isbn, bookId, edition) };

    this.entries.set(isbn.toPrimitives(), entry);

    return entry;
  }
}

export class FakeMetadataProvider extends MetadataProvider {
  readonly requested: string[] = [];
  readonly requestedWithinTransaction: boolean[] = [];
  match: Nullish<BookMatch>;
  error: Nullish<Error>;

  constructor(private readonly uow: FakeUnitOfWork) {
    super();
  }

  async findByIsbn(isbn: Isbn): Promise<Nullish<BookMatch>> {
    this.requested.push(isbn.toPrimitives());
    this.requestedWithinTransaction.push(this.uow.isRunning);

    if (this.error) {
      throw this.error;
    }

    return this.match;
  }

  async searchByTitle(): Promise<BookMatch[]> {
    return this.match ? [this.match] : [];
  }
}
