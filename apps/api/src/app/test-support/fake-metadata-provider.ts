import {
  type BookMatch,
  type BookSource,
  type FoundBook,
  type FoundBookInformation,
  type FoundEdition,
  type FoundEditionInformation,
  MetadataProvider,
  MetadataProviderUnavailableException,
  type TitleSearch,
} from '@owned/catalog-application';
import type { Nullish } from '@owned/custom-types';
import { Isbn } from '@owned/shared-kernel';

export class FakeMetadataProvider extends MetadataProvider {
  readonly requests: (string | TitleSearch)[] = [];
  readonly editions = new Map<string, BookMatch>();
  readonly bookInformation = new Map<string, FoundBookInformation>();
  readonly editionInformation = new Map<string, FoundEditionInformation>();
  isDown = false;

  async findByIsbn(isbn: Isbn): Promise<Nullish<BookMatch>> {
    this.register(isbn.toPrimitives());

    return this.editions.get(isbn.toPrimitives());
  }

  async searchByTitle(search: TitleSearch): Promise<BookMatch[]> {
    this.register(search);

    return [...this.editions.values()];
  }

  async findBook(source: BookSource): Promise<Nullish<FoundBook>> {
    this.register(source.bookId);

    return [...this.editions.values()].find(({ book }) => book.source.bookId === source.bookId)
      ?.book;
  }

  async findEditions({ source }: FoundBook): Promise<FoundEdition[]> {
    this.register(`editions of ${source.bookId}`);

    return [...this.editions]
      .filter(([, { book }]) => book.source.bookId === source.bookId)
      .map(([isbn, { edition }]) => ({ isbn: Isbn.fromString(isbn), details: edition }));
  }

  async findBookInformation(source: BookSource): Promise<Nullish<FoundBookInformation>> {
    this.register(`information of ${source.bookId}`);

    return this.bookInformation.get(source.bookId);
  }

  async findEditionInformation(isbn: Isbn): Promise<Nullish<FoundEditionInformation>> {
    this.register(`information of ${isbn.toPrimitives()}`);

    return this.editionInformation.get(isbn.toPrimitives());
  }

  private register(request: string | TitleSearch): void {
    this.requests.push(request);

    if (this.isDown) {
      throw new MetadataProviderUnavailableException('fake', new Error('down'));
    }
  }
}
