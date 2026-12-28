import {
  type AddOwnedBookUseCase,
  type AddWantedBookUseCase,
  AlreadyOwnedException,
  type BookDirectory,
  type CollectionRepository,
} from '@owned/collection-application';
import { BookReference, createEntryKey } from '@owned/collection-domain';
import type { Nullish } from '@owned/custom-types';
import { Isbn, UserId } from '@owned/shared-kernel';
import type { EntryJournal } from '@owned/sync-journal';
import type { EntryState } from '@owned/sync-protocol';

import type { OperationOutcome } from './operation-outcome';

export class EntryOperations {
  constructor(
    private readonly addOwnedBook: AddOwnedBookUseCase,
    private readonly addWantedBook: AddWantedBookUseCase,
    private readonly collection: CollectionRepository,
    private readonly directory: BookDirectory,
    private readonly journal: EntryJournal,
  ) {}

  async apply(
    userId: string,
    { bookId: sentBookId, ...state }: EntryState,
  ): Promise<OperationOutcome> {
    const { hlc } = state.isKept;
    const current = await this.journal.find(userId, state.key);

    if (current && current.isKept.hlc >= hlc) {
      return { status: 'superseded' };
    }
    if (!state.isKept.value) {
      await this.remove(userId, state, sentBookId?.value);
      await this.journal.flush(hlc);
      await this.journal.record(userId, state);

      return { status: 'accepted' };
    }

    const bookId = await this.findBookId(userId, state.isbn, sentBookId?.value);

    if (!bookId && !state.isbn) {
      return { status: 'rejected', reason: 'unknown-book' };
    }

    try {
      const addBook = state.list === 'owned' ? this.addOwnedBook : this.addWantedBook;
      await addBook.execute({
        userId,
        bookId,
        isbn: state.isbn,
        label: state.label?.value,
        formats: state.formats?.value,
      });
    } catch (error) {
      if (error instanceof AlreadyOwnedException) {
        return { status: 'rejected', reason: 'already-owned' };
      }

      throw error;
    }

    await this.journal.flush(hlc);
    await this.journal.record(userId, {
      ...state,
      ...(bookId && { bookId: { value: bookId, hlc } }),
    });

    return { status: 'accepted' };
  }

  private async remove(
    userId: string,
    { key, list, isbn }: EntryState,
    bookId: Nullish<string>,
  ): Promise<void> {
    const user = UserId.fromString(userId);
    const { ownedBooks, wantedBooks } = await this.collection.findByBook(
      user,
      BookReference.fromPrimitives({ bookId, isbn }),
    );
    const isIt = ({ reference }: { reference: BookReference }) =>
      createEntryKey(list, reference) === key;

    if (list === 'owned') {
      for (const { id } of ownedBooks.filter(isIt)) {
        await this.collection.removeOwnedBook(user, id);
      }
    } else {
      for (const { id } of wantedBooks.filter(isIt)) {
        await this.collection.removeWantedBook(user, id);
      }
    }
  }

  private async findBookId(
    userId: string,
    isbn: Nullish<string>,
    sentBookId: Nullish<string>,
  ): Promise<string | undefined> {
    const user = UserId.fromString(userId);

    if (
      sentBookId &&
      (await this.directory.isKnown(
        BookReference.fromPrimitives({ bookId: sentBookId, isbn }),
        user,
      ))
    ) {
      return sentBookId;
    }
    if (!isbn) {
      return undefined;
    }

    const bookIds = await this.directory.findBookIds([Isbn.fromString(isbn)], user);

    return bookIds.get(isbn)?.toPrimitives();
  }
}
