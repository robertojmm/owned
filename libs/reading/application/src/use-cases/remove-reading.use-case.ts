import { type UnitOfWork, UseCase } from '@owned/domain-driven-design-application';
import { Uuid } from '@owned/domain-driven-design-domain';
import { BookId, UserId } from '@owned/shared-kernel';

import type { ReadingRepository } from '../ports/reading.repository';

export interface RemoveReadingInput {
  userId: string;
  bookId: string;
  id: string;
}

export class RemoveReadingUseCase extends UseCase<RemoveReadingInput> {
  constructor(
    private readonly readings: ReadingRepository,
    private readonly uow: UnitOfWork,
  ) {
    super();
  }

  async execute(input: RemoveReadingInput): Promise<void> {
    const userId = UserId.fromString(input.userId);

    await this.uow.run(async () => {
      const history = await this.readings.findForUpdate(userId, BookId.fromString(input.bookId));
      await this.readings.save(userId, history.withoutReading(Uuid.fromString(input.id)));
    });
  }
}
