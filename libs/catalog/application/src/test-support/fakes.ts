import { Book, Edition } from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';
import { UnitOfWork } from '@owned/domain-driven-design-application';
import { BookId, type Isbn } from '@owned/shared-kernel';

import {
  type CatalogEntry,
  CatalogRepository,
  type SourceState,
} from '../ports/catalog.repository';
import {
  type BookMatch,
  type BookSource,
  type FoundBook,
  type FoundEdition,
  MetadataProvider,
} from '../ports/metadata-provider';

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
  private readonly books: { book: Book; state: SourceState }[] = [];

  async findByIsbn(isbn: Isbn): Promise<Nullish<CatalogEntry>> {
    return this.entries.get(isbn.toPrimitives());
  }

  async findBook(id: BookId): Promise<Nullish<Book>> {
    return this.books.find(({ book }) => book.id.isEqualTo(id))?.book;
  }

  async findBookBySource({ provider, bookId }: BookSource): Promise<Nullish<Book>> {
    return this.books.find(
      ({ state: { source } }) => source.provider === provider && source.bookId === bookId,
    )?.book;
  }

  async findOrAddBook({ source, ...details }: FoundBook): Promise<Book> {
    const book = new Book(BookId.generate(), details);

    this.books.push({ book, state: { source, editionsFetchedAt: undefined } });

    return book;
  }

  async findEditions(bookId: BookId): Promise<Edition[]> {
    return [...this.entries.values()]
      .map(({ edition }) => edition)
      .filter(edition => edition.bookId.isEqualTo(bookId));
  }

  async findSources(bookId: BookId): Promise<SourceState[]> {
    return this.books.filter(({ book }) => book.id.isEqualTo(bookId)).map(({ state }) => state);
  }

  async addEditions(source: BookSource, editions: Edition[], fetchedAt: Date): Promise<void> {
    for (const entry of this.books) {
      if (entry.state.source.bookId === source.bookId) {
        entry.state = { source, editionsFetchedAt: fetchedAt };

        for (const edition of editions) {
          this.entries.set(edition.isbn.toPrimitives(), { book: entry.book, edition });
        }
      }
    }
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
  editions: FoundEdition[] = [];
  listings = 0;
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

  async findBook({ bookId }: BookSource): Promise<Nullish<FoundBook>> {
    this.requested.push(bookId);

    return this.match?.book;
  }

  async findEditions(): Promise<FoundEdition[]> {
    this.listings++;

    if (this.error) {
      throw this.error;
    }

    return this.editions;
  }

  async searchByTitle(): Promise<BookMatch[]> {
    return this.match ? [this.match] : [];
  }
}
