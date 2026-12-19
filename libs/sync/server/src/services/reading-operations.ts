import {
  BookNotOwnedException,
  type RateBookUseCase,
  type RemoveRatingUseCase,
  type RemoveReadingUseCase,
  type SaveReadingUseCase,
} from '@owned/reading-application';
import {
  AlreadyReadingException,
  InvalidReadingDatesException,
  NotReadException,
} from '@owned/reading-domain';
import type { ReadingJournal } from '@owned/sync-journal';
import type { ReadingOperation, ReadingState } from '@owned/sync-protocol';

import type { OperationOutcome, RejectionReason } from './operation-outcome';

export class ReadingOperations {
  constructor(
    private readonly saveReading: SaveReadingUseCase,
    private readonly removeReading: RemoveReadingUseCase,
    private readonly rateBook: RateBookUseCase,
    private readonly removeRating: RemoveRatingUseCase,
    private readonly journal: ReadingJournal,
  ) {}

  async apply(
    userId: string,
    operation: ReadingOperation,
    state: ReadingState,
  ): Promise<OperationOutcome> {
    const current = await this.journal.find(userId, state.key);

    if (current && current.hlc >= state.hlc) {
      return { status: 'superseded' };
    }

    try {
      await this.change(userId, operation);
    } catch (error) {
      const reason = toReason(error);

      if (reason) {
        return { status: 'rejected', reason };
      }

      throw error;
    }

    await this.journal.flush(state.hlc);
    await this.journal.record(userId, state);

    return { status: 'accepted' };
  }

  private async change(userId: string, operation: ReadingOperation): Promise<void> {
    const { bookId } = operation;

    switch (operation.type) {
      case 'save-reading':
        await this.saveReading.execute({ ...operation.reading, userId, bookId });
        break;
      case 'remove-reading':
        await this.removeReading.execute({ userId, bookId, id: operation.readingId });
        break;
      case 'rate':
        await this.rateBook.execute({ userId, bookId, rating: operation.rating });
        break;
      case 'unrate':
        await this.removeRating.execute({ userId, bookId });
        break;
    }
  }
}

function toReason(error: unknown): RejectionReason | undefined {
  if (error instanceof BookNotOwnedException) {
    return 'not-owned';
  }
  if (error instanceof AlreadyReadingException) {
    return 'already-reading';
  }
  if (error instanceof NotReadException) {
    return 'not-read';
  }

  return error instanceof InvalidReadingDatesException ? 'invalid' : undefined;
}
