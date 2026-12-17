import { BookChecker, type CheckResult } from '@owned/collection-domain';
import { Query } from '@owned/domain-driven-design-application';

import { type BookInput, parseBookInput } from '../inputs/book-input';
import type { CollectionRepository } from '../ports/collection.repository';
import { type EntryView, toEntryView } from '../views/entry-view';

export interface CheckView extends CheckResult {
  ownedBooks: EntryView[];
  wantedBooks: EntryView[];
}

export class CheckBookQuery extends Query<BookInput, CheckView> {
  constructor(private readonly collection: CollectionRepository) {
    super();
  }

  async execute(input: BookInput): Promise<CheckView> {
    const { userId, reference } = parseBookInput(input);
    const entries = await this.collection.findByBook(userId, reference);

    return {
      ...BookChecker.check(reference, entries),
      ownedBooks: entries.ownedBooks.map(toEntryView),
      wantedBooks: entries.wantedBooks.map(toEntryView),
    };
  }
}
