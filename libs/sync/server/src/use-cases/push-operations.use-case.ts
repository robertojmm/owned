import {
  type AddOwnedBookUseCase,
  type AddWantedBookUseCase,
  AlreadyOwnedException,
  type BookDirectory,
  type CollectionRepository,
} from '@owned/collection-application';
import { BookReference } from '@owned/collection-domain';
import type { Nullish } from '@owned/custom-types';
import type { Database } from '@owned/database';
import { type Clock, UseCase } from '@owned/domain-driven-design-application';
import { DomainException } from '@owned/domain-driven-design-domain';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { BookId, Isbn, UserId } from '@owned/shared-kernel';
import type { EntryJournal } from '@owned/sync-journal';
import {
  createEntryKey,
  type EntryState,
  Hlc,
  type Operation,
  toEntryState,
} from '@owned/sync-protocol';

export const MAX_OPERATIONS_AT_ONCE = 100;
export const CLOCK_TOLERANCE_IN_MS = 5 * 60 * 1000;

export type RejectionReason = 'already-owned' | 'clock-ahead' | 'invalid' | 'unknown-book';

export type OperationOutcome =
  | { status: 'accepted' | 'superseded' }
  | { status: 'rejected'; reason: RejectionReason };

export type OperationResult = OperationOutcome & { id: string };

export interface PushOperationsInput {
  userId: string;
  operations: Operation[];
}

export interface PushedOperations {
  results: OperationResult[];
  serverTime: number;
}

export class PushOperationsUseCase extends UseCase<PushOperationsInput, PushedOperations> {
  constructor(
    private readonly addOwnedBook: AddOwnedBookUseCase,
    private readonly addWantedBook: AddWantedBookUseCase,
    private readonly collection: CollectionRepository,
    private readonly directory: BookDirectory,
    private readonly journal: EntryJournal,
    private readonly uow: KyselyUnitOfWork<Database>,
    private readonly clock: Clock,
  ) {
    super();
  }

  async execute({ userId, operations }: PushOperationsInput): Promise<PushedOperations> {
    const results: OperationResult[] = [];

    for (const operation of operations) {
      results.push({ id: operation.id, ...(await this.push(userId, operation)) });
    }

    return { results, serverTime: this.clock.now().getTime() };
  }

  private async push(userId: string, operation: Operation): Promise<OperationOutcome> {
    const state = parse(operation);

    if (!state) {
      return { status: 'rejected', reason: 'invalid' };
    }

    return this.uow.run(async () => {
      await this.journal.lock(userId);
      const known = await this.findOutcome(userId, operation.id);

      if (known) {
        return known;
      }
      if (
        Hlc.fromString(operation.hlc).isAheadOf(this.clock.now().getTime(), CLOCK_TOLERANCE_IN_MS)
      ) {
        return { status: 'rejected', reason: 'clock-ahead' };
      }

      const outcome = await this.apply(userId, operation.type, state);
      await this.keepOutcome(userId, operation.id, outcome);

      return outcome;
    });
  }

  private async apply(
    userId: string,
    type: Operation['type'],
    { bookId: sentBookId, ...state }: EntryState,
  ): Promise<OperationOutcome> {
    const { hlc } = state.isKept;
    const current = await this.journal.find(userId, state.key);

    if (current && current.isKept.hlc >= hlc) {
      return { status: 'superseded' };
    }
    if (type === 'remove') {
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
      await addBook.execute({ userId, bookId, isbn: state.isbn, label: state.label?.value });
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
      toReference(bookId, isbn),
    );
    const isIt = ({ reference }: { reference: BookReference }) =>
      createEntryKey(list, reference.toPrimitives()) === key;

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

    if (sentBookId && (await this.directory.isKnown(toReference(sentBookId, isbn), user))) {
      return sentBookId;
    }
    if (!isbn) {
      return undefined;
    }

    const bookIds = await this.directory.findBookIds([Isbn.fromString(isbn)], user);

    return bookIds.get(isbn)?.toPrimitives();
  }

  private async findOutcome(
    userId: string,
    operationId: string,
  ): Promise<OperationOutcome | undefined> {
    const row = await this.uow.db
      .selectFrom('processedOperation')
      .select(['status', 'reason'])
      .where('userId', '=', userId)
      .where('operationId', '=', operationId)
      .executeTakeFirst();

    return (
      row && ({ status: row.status, ...(row.reason && { reason: row.reason }) } as OperationOutcome)
    );
  }

  private async keepOutcome(
    userId: string,
    operationId: string,
    outcome: OperationOutcome,
  ): Promise<void> {
    await this.uow.db
      .insertInto('processedOperation')
      .values({
        userId,
        operationId,
        status: outcome.status,
        reason: outcome.status === 'rejected' ? outcome.reason : null,
      })
      .execute();
  }
}

function parse(operation: Operation): EntryState | undefined {
  try {
    return toEntryState(operation);
  } catch (error) {
    if (error instanceof DomainException) {
      return undefined;
    }

    throw error;
  }
}

function toReference(bookId: Nullish<string>, isbn: Nullish<string>): BookReference {
  return new BookReference({
    bookId: bookId ? BookId.fromString(bookId) : undefined,
    isbn: isbn ? Isbn.fromString(isbn) : undefined,
  });
}
