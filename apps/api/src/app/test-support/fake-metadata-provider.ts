import {
  type BookMatch,
  MetadataProvider,
  MetadataProviderUnavailableException,
  type TitleSearch,
} from '@owned/catalog-application';
import type { Nullish } from '@owned/custom-types';
import type { Isbn } from '@owned/shared-kernel';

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

  private register(request: string | TitleSearch): void {
    this.requests.push(request);

    if (this.isDown) {
      throw new MetadataProviderUnavailableException('fake', new Error('down'));
    }
  }
}
