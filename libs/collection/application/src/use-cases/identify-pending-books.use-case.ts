import { BookReference } from '@owned/collection-domain';
import {
  UnavailableException,
  type UnitOfWork,
  UseCase,
} from '@owned/domain-driven-design-application';
import { Isbn, type UserId } from '@owned/shared-kernel';

import type { BookIdentifier } from '../ports/book-identifier';
import type { CollectionRepository } from '../ports/collection.repository';
import type { IdentificationQueue } from '../ports/identification-queue';
import type { PendingBooksReader } from '../ports/pending-books-reader';
import type { AddOwnedBookUseCase } from './add-owned-book.use-case';
import type { AddWantedBookUseCase } from './add-wanted-book.use-case';

export const PAUSE_BETWEEN_BOOKS_IN_MS = 2_000;
export const RETRY_DELAYS_IN_SECONDS = [60, 5 * 60, 30 * 60];

export interface IdentifyPendingBooksInput {
  isbns: string[];
  attempt: number;
}

export class IdentifyPendingBooksUseCase extends UseCase<IdentifyPendingBooksInput> {
  constructor(
    private readonly pendingBooks: PendingBooksReader,
    private readonly identifier: BookIdentifier,
    private readonly collection: CollectionRepository,
    private readonly addOwnedBook: AddOwnedBookUseCase,
    private readonly addWantedBook: AddWantedBookUseCase,
    private readonly identification: IdentificationQueue,
    private readonly uow: UnitOfWork,
    private readonly wait: (timeInMs: number) => Promise<unknown>,
  ) {
    super();
  }

  async execute({ isbns, attempt }: IdentifyPendingBooksInput): Promise<void> {
    const unanswered: Isbn[] = [];
    let hasAsked = false;

    for (const isbn of isbns.map(isbn => Isbn.fromString(isbn))) {
      const readers = await this.pendingBooks.findReaders(isbn);

      if (readers.length === 0) {
        continue;
      }
      if (hasAsked) {
        await this.wait(PAUSE_BETWEEN_BOOKS_IN_MS);
      }
      hasAsked = true;

      try {
        for (const userId of readers) {
          await this.identify(isbn, userId);
        }
      } catch (error) {
        if (!(error instanceof UnavailableException)) {
          throw error;
        }
        unanswered.push(isbn);
      }
    }

    const delayInSeconds = RETRY_DELAYS_IN_SECONDS[attempt - 1];

    if (unanswered.length > 0 && delayInSeconds !== undefined) {
      await this.identification.request(unanswered, { delayInSeconds, attempt: attempt + 1 });
    }
  }

  private async identify(isbn: Isbn, userId: UserId): Promise<void> {
    const bookId = await this.identifier.findBookId(isbn, userId);

    if (!bookId) {
      return;
    }

    const book = {
      userId: userId.toPrimitives(),
      bookId: bookId.toPrimitives(),
      isbn: isbn.toPrimitives(),
    };

    await this.uow.run(async () => {
      const { ownedBooks, wantedBooks } = await this.collection.findByBook(
        userId,
        new BookReference({ isbn }),
      );
      const pendingWishes = wantedBooks.filter(({ reference }) => !reference.isIdentified);

      if (ownedBooks.some(({ reference }) => !reference.isIdentified)) {
        await this.addOwnedBook.execute(book);
      } else if (ownedBooks.length > 0) {
        for (const { id } of pendingWishes) {
          await this.collection.removeWantedBook(userId, id);
        }
      } else if (pendingWishes.length > 0) {
        await this.addWantedBook.execute(book);
      }
    });
  }
}
