import type { FindEditionUseCase } from '@owned/catalog-application';
import { BookIdentifier } from '@owned/collection-application';
import type { Nullish } from '@owned/custom-types';
import { NotFoundException } from '@owned/domain-driven-design-application';
import { BookId, type Isbn, type UserId } from '@owned/shared-kernel';

export class CatalogBookIdentifier extends BookIdentifier {
  constructor(private readonly findEdition: FindEditionUseCase) {
    super();
  }

  async findBookId(isbn: Isbn, userId: UserId): Promise<Nullish<BookId>> {
    try {
      const { book } = await this.findEdition.execute({
        isbn: isbn.toPrimitives(),
        userId: userId.toPrimitives(),
        canShare: false,
      });

      return BookId.fromString(book.id);
    } catch (error) {
      if (error instanceof NotFoundException) {
        return undefined;
      }

      throw error;
    }
  }
}
