import {
  type BookMatch,
  type BookSource,
  type FoundBook,
  type FoundEdition,
  MetadataProvider,
  MetadataProviderUnavailableException,
  type TitleSearch,
} from '@owned/catalog-application';
import type { Nullish } from '@owned/custom-types';
import { Isbn } from '@owned/shared-kernel';

export class FakeMetadataProvider extends MetadataProvider {
  readonly requests: (string | TitleSearch)[] = [];
  readonly editions = new Map<string, BookMatch>();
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

  private register(request: string | TitleSearch): void {
    this.requests.push(request);

    if (this.isDown) {
      throw new MetadataProviderUnavailableException('fake', new Error('down'));
    }
  }
}
