import { Query } from '@owned/domain-driven-design-application';
import { UserId } from '@owned/shared-kernel';

import type { ReadingRepository } from '../ports/reading.repository';
import { type ReadingHistoryView, toReadingHistoryView } from '../views/reading-history-view';

export interface ListReadingsInput {
  userId: string;
}

export class ListReadingsQuery extends Query<ListReadingsInput, ReadingHistoryView[]> {
  constructor(private readonly readings: ReadingRepository) {
    super();
  }

  async execute({ userId }: ListReadingsInput): Promise<ReadingHistoryView[]> {
    const histories = await this.readings.findOfOwnedBooks(UserId.fromString(userId));

    return histories.map(toReadingHistoryView);
  }
}
