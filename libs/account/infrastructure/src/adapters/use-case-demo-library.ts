import { randomUUID } from 'node:crypto';

import { DemoLibrary } from '@owned/account-application';
import type { CatalogRepository } from '@owned/catalog-application';
import type { AddOwnedBookUseCase, AddWantedBookUseCase } from '@owned/collection-application';
import type { UnitOfWork } from '@owned/domain-driven-design-application';
import type { RateBookUseCase, SaveReadingUseCase } from '@owned/reading-application';
import { Isbn } from '@owned/shared-kernel';

import { DEMO_BOOKS, type DemoReading } from '../fixtures/demo-books';

const ONE_DAY_IN_MS = 24 * 60 * 60 * 1000;

export interface DemoLibraryUseCases {
  addOwnedBook: AddOwnedBookUseCase;
  addWantedBook: AddWantedBookUseCase;
  saveReading: SaveReadingUseCase;
  rateBook: RateBookUseCase;
}

export class UseCaseDemoLibrary extends DemoLibrary {
  constructor(
    private readonly catalog: CatalogRepository,
    private readonly uow: UnitOfWork,
    private readonly useCases: DemoLibraryUseCases,
  ) {
    super();
  }

  async fill(userId: string, today: Date): Promise<void> {
    const { addOwnedBook, addWantedBook, saveReading, rateBook } = this.useCases;

    for (const { isbn, match, shelf, formats, readings, rating } of DEMO_BOOKS) {
      const { book } = await this.uow.run(() =>
        this.catalog.findOrAdd(Isbn.fromString(isbn), match),
      );
      const bookId = book.id.toPrimitives();

      if (shelf === 'wanted') {
        await addWantedBook.execute({ userId, bookId, isbn });
        continue;
      }

      await addOwnedBook.execute({ userId, bookId, isbn, formats });

      for (const reading of readings) {
        await saveReading.execute({ userId, bookId, id: randomUUID(), ...datesOf(reading, today) });
      }
      if (rating) {
        await rateBook.execute({ userId, bookId, rating });
      }
    }
  }
}

function datesOf({ finishedDaysAgo, days }: DemoReading, today: Date) {
  const finished = finishedDaysAgo === undefined ? undefined : daysBefore(today, finishedDaysAgo);
  const started = daysBefore(today, (finishedDaysAgo ?? 0) + days - 1);

  return { isFinished: finished !== undefined, startedOn: started, finishedOn: finished };
}

function daysBefore(today: Date, days: number): string {
  return new Date(today.getTime() - days * ONE_DAY_IN_MS).toISOString().slice(0, 10);
}
