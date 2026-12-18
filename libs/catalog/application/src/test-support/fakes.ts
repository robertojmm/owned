import { Book, Edition } from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';
import { UnitOfWork } from '@owned/domain-driven-design-application';
import { BookId, type Isbn, type UserId } from '@owned/shared-kernel';

import { BookUsage } from '../ports/book-usage';
import {
  type CatalogEntry,
  CatalogRepository,
  type KeptManualBook,
  type KnownBook,
  type ManualBook,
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
  readonly manualBooks: KeptManualBook[] = [];
  private readonly books: { book: Book; state: SourceState }[] = [];

  async findByIsbn(isbn: Isbn, userId: UserId): Promise<Nullish<CatalogEntry>> {
    const manual = this.findVisible(userId).find(({ edition }) => edition?.isbn.isEqualTo(isbn));

    return manual?.edition
      ? { book: manual.book, edition: manual.edition }
      : this.entries.get(isbn.toPrimitives());
  }

  async findBook(id: BookId, userId: UserId): Promise<Nullish<Book>> {
    return [...this.findVisible(userId), ...this.books].find(({ book }) => book.id.isEqualTo(id))
      ?.book;
  }

  async findBookBySource({ provider, bookId }: BookSource): Promise<Nullish<Book>> {
    return this.books.find(
      ({ state: { source } }) => source.provider === provider && source.bookId === bookId,
    )?.book;
  }

  async findKnownBooks(sources: readonly BookSource[]): Promise<KnownBook[]> {
    const books = await Promise.all(
      sources.map(async source => ({ source, book: await this.findBookBySource(source) })),
    );

    return books.flatMap(({ source, book }) => (book ? [{ id: book.id, source }] : []));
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

  async addManualBook(book: ManualBook, ownerId: Nullish<UserId>): Promise<void> {
    this.manualBooks.push({ ...book, ownerId });
  }

  async findManualBook(id: BookId): Promise<Nullish<KeptManualBook>> {
    return this.manualBooks.find(({ book }) => book.id.isEqualTo(id));
  }

  async replaceManualBook(manual: ManualBook, ownerId: Nullish<UserId>): Promise<void> {
    await this.removeManualBook(manual.book.id);
    await this.addManualBook(manual, ownerId);
  }

  async removeManualBook(id: BookId): Promise<void> {
    this.manualBooks.splice(
      this.manualBooks.findIndex(({ book }) => book.id.isEqualTo(id)),
      1,
    );
  }

  async searchManualBooks(text: string, userId: UserId): Promise<ManualBook[]> {
    return this.findVisible(userId).filter(({ book }) => book.title.includes(text));
  }

  private findVisible(userId: UserId): ManualBook[] {
    return this.manualBooks.filter(({ ownerId }) => !ownerId || ownerId.isEqualTo(userId));
  }

  async findOrAdd(isbn: Isbn, { book, edition }: BookMatch): Promise<CatalogEntry> {
    const bookId = BookId.generate();
    const entry = { book: new Book(bookId, book), edition: new Edition(isbn, bookId, edition) };

    this.entries.set(isbn.toPrimitives(), entry);

    return entry;
  }
}

export class FakeBookUsage extends BookUsage {
  hasOthers = false;
  readonly editions: Nullish<string>[] = [];
  readonly removed: string[] = [];

  async isUsedByOthers(): Promise<boolean> {
    return this.hasOthers;
  }

  async setEdition(_bookId: BookId, isbn: Nullish<Isbn>): Promise<void> {
    this.editions.push(isbn?.toPrimitives());
  }

  async remove(bookId: BookId): Promise<void> {
    this.removed.push(bookId.toPrimitives());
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
    if (this.error) {
      throw this.error;
    }

    return this.match ? [this.match] : [];
  }
}
