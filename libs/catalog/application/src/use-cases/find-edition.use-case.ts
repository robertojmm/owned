import {
  NotFoundException,
  type UnitOfWork,
  UseCase,
} from '@owned/domain-driven-design-application';
import { Isbn, UserId } from '@owned/shared-kernel';

import type { CatalogRepository } from '../ports/catalog.repository';
import type { MetadataProvider } from '../ports/metadata-provider';
import { type EditionView, toEditionView } from '../views/edition-view';

export interface FindEditionInput {
  isbn: string;
  userId: string;
}

export class FindEditionUseCase extends UseCase<FindEditionInput, EditionView> {
  constructor(
    private readonly catalog: CatalogRepository,
    private readonly provider: MetadataProvider,
    private readonly uow: UnitOfWork,
  ) {
    super();
  }

  async execute(input: FindEditionInput): Promise<EditionView> {
    const isbn = Isbn.fromString(input.isbn);
    const known = await this.catalog.findByIsbn(isbn, UserId.fromString(input.userId));

    if (known) {
      return toEditionView(known);
    }

    const match = await this.provider.findByIsbn(isbn);

    if (!match) {
      throw new NotFoundException('Edition', isbn.toPrimitives());
    }

    return toEditionView(await this.uow.run(() => this.catalog.findOrAdd(isbn, match)));
  }
}
