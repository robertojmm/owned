import {
  NotFoundException,
  type UnitOfWork,
  UseCase,
} from '@owned/domain-driven-design-application';
import { Isbn, UserId } from '@owned/shared-kernel';

import type { CatalogRepository } from '../ports/catalog.repository';
import type { CoverSearches } from '../ports/cover-searches';
import type { MetadataProvider } from '../ports/metadata-provider';
import { canEdit } from '../services/manual-book-editor';
import { type EditionView, toEditionView } from '../views/edition-view';

export interface FindEditionInput {
  isbn: string;
  userId: string;
  canShare: boolean;
}

export class FindEditionUseCase extends UseCase<FindEditionInput, EditionView> {
  constructor(
    private readonly catalog: CatalogRepository,
    private readonly provider: MetadataProvider,
    private readonly uow: UnitOfWork,
    private readonly coverSearches: CoverSearches,
  ) {
    super();
  }

  async execute({ canShare, ...input }: FindEditionInput): Promise<EditionView> {
    const isbn = Isbn.fromString(input.isbn);
    const userId = UserId.fromString(input.userId);
    const known = await this.catalog.findByIsbn(isbn, userId);

    if (known) {
      const manual = await this.catalog.findManualBook(known.book.id);

      return toEditionView(known, {
        isManual: manual !== undefined,
        isEditable: canEdit({ userId, canShare }, manual),
        isCommon: !manual?.ownerId,
      });
    }

    const match = await this.provider.findByIsbn(isbn);

    if (!match) {
      throw new NotFoundException('Edition', isbn.toPrimitives());
    }

    const added = await this.uow.run(() => this.catalog.findOrAdd(isbn, match));

    if (!added.edition.coverUrl) {
      await this.coverSearches.request(added.book.id);
    }

    return toEditionView(added);
  }
}
