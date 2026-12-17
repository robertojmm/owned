import { Query } from '@owned/domain-driven-design-application';
import { UserId } from '@owned/shared-kernel';

import type { CollectionRepository } from '../ports/collection.repository';
import { type EntryView, toEntryView } from '../views/entry-view';

export interface ListPendingBooksInput {
  userId: string;
}

export interface PendingBooksView {
  ownedBooks: EntryView[];
  wantedBooks: EntryView[];
}

export class ListPendingBooksQuery extends Query<ListPendingBooksInput, PendingBooksView> {
  constructor(private readonly collection: CollectionRepository) {
    super();
  }

  async execute({ userId }: ListPendingBooksInput): Promise<PendingBooksView> {
    const { ownedBooks, wantedBooks } = await this.collection.findPending(
      UserId.fromString(userId),
    );

    return { ownedBooks: ownedBooks.map(toEntryView), wantedBooks: wantedBooks.map(toEntryView) };
  }
}
