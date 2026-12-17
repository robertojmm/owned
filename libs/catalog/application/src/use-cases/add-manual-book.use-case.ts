import { Book, Edition } from '@owned/catalog-domain';
import type { Nullish } from '@owned/custom-types';
import { type UnitOfWork, UseCase } from '@owned/domain-driven-design-application';
import { BookId, Isbn, UserId } from '@owned/shared-kernel';

import { EditionAlreadyKnownException } from '../exceptions/edition-already-known.exception';
import type { CatalogRepository } from '../ports/catalog.repository';

export interface AddManualBookInput {
  userId: string;
  isShared: boolean;
  title: string;
  authors: readonly string[];
  edition?: Nullish<{
    isbn: string;
    publisher?: Nullish<string>;
    publishedYear?: Nullish<number>;
  }>;
}

export class AddManualBookUseCase extends UseCase<AddManualBookInput, { id: string }> {
  constructor(
    private readonly catalog: CatalogRepository,
    private readonly uow: UnitOfWork,
  ) {
    super();
  }

  async execute(input: AddManualBookInput): Promise<{ id: string }> {
    const userId = UserId.fromString(input.userId);
    const book = new Book(BookId.generate(), input);
    const edition = createEdition(book, input);

    await this.uow.run(async () => {
      if (edition && (await this.catalog.findByIsbn(edition.isbn, userId))) {
        throw new EditionAlreadyKnownException(edition.isbn);
      }

      await this.catalog.addManualBook({ book, edition }, input.isShared ? undefined : userId);
    });

    return { id: book.id.toPrimitives() };
  }
}

function createEdition(book: Book, { edition }: AddManualBookInput): Nullish<Edition> {
  if (!edition) {
    return undefined;
  }

  const { isbn, ...details } = edition;

  return new Edition(Isbn.fromString(isbn), book.id, { title: book.title, ...details });
}
