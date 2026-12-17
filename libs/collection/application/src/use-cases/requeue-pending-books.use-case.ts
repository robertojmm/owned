import { UseCase } from '@owned/domain-driven-design-application';

import type { IdentificationQueue } from '../ports/identification-queue';
import type { PendingBooksReader } from '../ports/pending-books-reader';

export class RequeuePendingBooksUseCase extends UseCase {
  constructor(
    private readonly pendingBooks: PendingBooksReader,
    private readonly identification: IdentificationQueue,
  ) {
    super();
  }

  async execute(): Promise<void> {
    const isbns = await this.pendingBooks.findIsbns();

    if (isbns.length > 0) {
      await this.identification.request(isbns, { delayInSeconds: 0 });
    }
  }
}
