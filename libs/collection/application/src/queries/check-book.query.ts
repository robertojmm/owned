import {
  BookChecker,
  type CheckResult,
  type OwnedBook,
  type WantedBook,
} from '@owned/collection-domain';
import type { Nullish } from '@owned/custom-types';
import { Query } from '@owned/domain-driven-design-application';

import { type BookInput, parseBookInput } from '../inputs/book-input';
import type { CollectionRepository } from '../ports/collection.repository';

export interface EntryView {
  id: string;
  isbn: Nullish<string>;
}

export interface CheckView extends CheckResult {
  ownedBooks: EntryView[];
  wantedBooks: EntryView[];
}

export class CheckBookQuery extends Query<BookInput, CheckView> {
  constructor(private readonly collection: CollectionRepository) {
    super();
  }

  async execute(input: BookInput): Promise<CheckView> {
    const { userId, bookId, reference } = parseBookInput(input);
    const entries = await this.collection.findByBook(userId, bookId);

    return {
      ...BookChecker.check(reference, entries),
      ownedBooks: entries.ownedBooks.map(toEntryView),
      wantedBooks: entries.wantedBooks.map(toEntryView),
    };
  }
}

function toEntryView({ id, reference }: OwnedBook | WantedBook): EntryView {
  return { id: id.toPrimitives(), isbn: reference.toPrimitives().isbn };
}
