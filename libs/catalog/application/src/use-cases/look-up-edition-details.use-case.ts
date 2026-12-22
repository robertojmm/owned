import { createEditionInformation } from '@owned/catalog-domain';
import { type Clock, type UnitOfWork, UseCase } from '@owned/domain-driven-design-application';
import { Isbn } from '@owned/shared-kernel';

import type { CatalogInformationRepository } from '../ports/catalog-information.repository';
import type { MetadataProvider } from '../ports/metadata-provider';

export const PAUSE_BETWEEN_EDITIONS_IN_MS = 2_000;

export interface LookUpEditionDetailsInput {
  isbns: string[];
}

export class LookUpEditionDetailsUseCase extends UseCase<LookUpEditionDetailsInput, void> {
  constructor(
    private readonly information: CatalogInformationRepository,
    private readonly provider: MetadataProvider,
    private readonly uow: UnitOfWork,
    private readonly clock: Clock,
    private readonly wait: (timeInMs: number) => Promise<unknown>,
  ) {
    super();
  }

  async execute({ isbns }: LookUpEditionDetailsInput): Promise<void> {
    let hasAsked = false;

    for (const code of new Set(isbns)) {
      const isbn = Isbn.fromString(code);

      if (await this.information.findEdition(isbn)) {
        continue;
      }
      if (hasAsked) {
        await this.wait(PAUSE_BETWEEN_EDITIONS_IN_MS);
      }
      hasAsked = true;

      const found = await this.provider.findEditionInformation(isbn);

      await this.uow.run(() =>
        this.information.saveEdition(isbn, createEditionInformation(found ?? {}), this.clock.now()),
      );
    }
  }
}
