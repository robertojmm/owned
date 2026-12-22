import {
  type BookMatch,
  type BookSource,
  type FoundBook,
  type FoundBookInformation,
  type FoundEdition,
  type FoundEditionInformation,
  MetadataProvider,
  type TitleSearch,
} from '@owned/catalog-application';
import type { Nullish } from '@owned/custom-types';
import type { Isbn } from '@owned/shared-kernel';
import type { TemporaryStore } from '@owned/temporary-store';

const ONE_DAY_IN_SECONDS = 60 * 60 * 24;

export class NotFoundCacheMetadataProviderDecorator extends MetadataProvider {
  constructor(
    private readonly name: string,
    private readonly provider: MetadataProvider,
    private readonly store: TemporaryStore,
  ) {
    super();
  }

  async findByIsbn(isbn: Isbn): Promise<Nullish<BookMatch>> {
    const key = `catalog:${this.name}:not-found:${isbn.toPrimitives()}`;

    if (await this.store.get(key)) {
      return undefined;
    }

    const match = await this.provider.findByIsbn(isbn);

    if (!match) {
      await this.store.set(key, true, ONE_DAY_IN_SECONDS);
    }

    return match;
  }

  searchByTitle(search: TitleSearch): Promise<BookMatch[]> {
    return this.provider.searchByTitle(search);
  }

  findBook(source: BookSource): Promise<Nullish<FoundBook>> {
    return this.provider.findBook(source);
  }

  findEditions(book: FoundBook): Promise<FoundEdition[]> {
    return this.provider.findEditions(book);
  }

  findBookInformation(source: BookSource): Promise<Nullish<FoundBookInformation>> {
    return this.provider.findBookInformation(source);
  }

  findEditionInformation(isbn: Isbn): Promise<Nullish<FoundEditionInformation>> {
    return this.provider.findEditionInformation(isbn);
  }
}
