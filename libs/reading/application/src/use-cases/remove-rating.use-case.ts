import { type UnitOfWork, UseCase } from '@owned/domain-driven-design-application';
import { BookId, UserId } from '@owned/shared-kernel';

import type { ReadingRepository } from '../ports/reading.repository';

export interface RemoveRatingInput {
  userId: string;
  bookId: string;
}

export class RemoveRatingUseCase extends UseCase<RemoveRatingInput> {
  constructor(
    private readonly readings: ReadingRepository,
    private readonly uow: UnitOfWork,
  ) {
    super();
  }

  async execute(input: RemoveRatingInput): Promise<void> {
    const userId = UserId.fromString(input.userId);

    await this.uow.run(async () => {
      const history = await this.readings.findForUpdate(userId, BookId.fromString(input.bookId));
      await this.readings.save(userId, history.withoutRating());
    });
  }
}
