import {
  Book,
  type BookInformation,
  Edition,
  type EditionInformation,
} from '@owned/catalog-domain';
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
  CatalogInformationRepository,
  type Fetched,
} from '../ports/catalog-information.repository';
import { type CoverImage, CoverImages } from '../ports/cover-images';
import { CoverSearches } from '../ports/cover-searches';
import {
  type BookMatch,
  type BookSource,
  type FoundBook,
  type FoundBookInformation,
  type FoundEdition,
  type FoundEditionInformation,
  MetadataProvider,
} from '../ports/metadata-provider';
import { type FoundSummary, SummaryProvider } from '../ports/summary-provider';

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

  async findBook(id: BookId, userId?: UserId): Promise<Nullish<Book>> {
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

  private findVisible(userId?: UserId): ManualBook[] {
    return this.manualBooks.filter(
      ({ ownerId }) => !ownerId || (userId !== undefined && ownerId.isEqualTo(userId)),
    );
  }

  async findOrAdd(isbn: Isbn, { book: found, edition }: BookMatch): Promise<CatalogEntry> {
    const book = (await this.findBookBySource(found.source)) ?? (await this.findOrAddBook(found));
    const entry = { book, edition: new Edition(isbn, book.id, edition) };

    this.entries.set(isbn.toPrimitives(), entry);

    return entry;
  }
}

export class FakeCoverSearches extends CoverSearches {
  readonly requested: string[] = [];

  async request(bookId: BookId): Promise<void> {
    this.requested.push(bookId.toPrimitives());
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
  bookInformation: Nullish<FoundBookInformation>;
  editionInformation: Nullish<FoundEditionInformation>;
  readonly informationRequests: string[] = [];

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

  async findBookInformation({ bookId }: BookSource): Promise<Nullish<FoundBookInformation>> {
    this.informationRequests.push(bookId);

    if (this.error) {
      throw this.error;
    }

    return this.bookInformation;
  }

  async findEditionInformation(isbn: Isbn): Promise<Nullish<FoundEditionInformation>> {
    this.informationRequests.push(isbn.toPrimitives());

    if (this.error) {
      throw this.error;
    }

    return this.editionInformation;
  }

  async searchByTitle(): Promise<BookMatch[]> {
    if (this.error) {
      throw this.error;
    }

    return this.match ? [this.match] : [];
  }
}

export class FakeSummaryProvider extends SummaryProvider {
  summaries: FoundSummary[] = [];
  error: Nullish<Error>;
  readonly requests: string[] = [];

  async findSummaries({ source }: FoundBook): Promise<FoundSummary[]> {
    this.requests.push(source.bookId);

    if (this.error) {
      throw this.error;
    }

    return this.summaries;
  }
}

export class InMemoryCatalogInformationRepository extends CatalogInformationRepository {
  readonly books = new Map<string, Fetched<BookInformation>>();
  readonly editions = new Map<string, Fetched<EditionInformation>>();

  async findBook(bookId: BookId): Promise<Nullish<Fetched<BookInformation>>> {
    return this.books.get(bookId.toPrimitives());
  }

  async saveBook(bookId: BookId, information: BookInformation, fetchedAt: Date): Promise<void> {
    this.books.set(bookId.toPrimitives(), { information, fetchedAt });
  }

  async findEdition(isbn: Isbn): Promise<Nullish<Fetched<EditionInformation>>> {
    return this.editions.get(isbn.toPrimitives());
  }

  async saveEdition(isbn: Isbn, information: EditionInformation, fetchedAt: Date): Promise<void> {
    this.editions.set(isbn.toPrimitives(), { information, fetchedAt });
  }

  async expireEditions(isbns: readonly Isbn[]): Promise<number> {
    let expired = 0;

    for (const isbn of isbns) {
      const kept = this.editions.get(isbn.toPrimitives());

      if (kept) {
        this.editions.set(isbn.toPrimitives(), { ...kept, fetchedAt: new Date(0) });
        expired++;
      }
    }

    return expired;
  }
}

export class FakeCoverImages extends CoverImages {
  readonly images = new Map<number, CoverImage>();
  readonly asked: number[] = [];

  async find(coverId: number): Promise<Nullish<CoverImage>> {
    this.asked.push(coverId);

    return this.images.get(coverId);
  }
}
