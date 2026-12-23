import { sql } from 'kysely';

import type { Nullish } from '@owned/custom-types';
import type { Database } from '@owned/database';
import type { Clock } from '@owned/domain-driven-design-application';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import {
  createRatingKey,
  createReadingKey,
  createReadingKeyPrefix,
  Hlc,
  type ReadingState,
  toReadingDates,
} from '@owned/sync-protocol';

import { SyncLog } from '../persistence/sync-log';
import { createStamp } from '../services/create-stamp';
import { reconcileReadings } from '../services/reconcile-readings';

interface TouchedBook {
  userId: string;
  bookId: string;
}

export class ReadingJournal {
  readonly #touched = new WeakMap<object, Map<string, TouchedBook>>();
  private readonly log: SyncLog<ReadingState>;

  constructor(
    private readonly uow: KyselyUnitOfWork<Database>,
    clock: Clock,
  ) {
    this.log = new SyncLog(uow, clock);
  }

  async lock(userId: string): Promise<void> {
    await this.log.lock(userId);
  }

  touch(userId: string, bookId: string): void {
    const transaction = this.uow.db;
    let books = this.#touched.get(transaction);

    if (!books) {
      books = new Map();
      this.#touched.set(transaction, books);
      this.uow.beforeCommit(() => this.flush());
    }

    books.set(`${userId}:${bookId}`, { userId, bookId });
  }

  async flush(preferredStamp?: Nullish<string>): Promise<void> {
    const books = this.#touched.get(this.uow.db);
    const touched = [...(books?.values() ?? [])];
    books?.clear();

    for (const { userId, bookId } of touched) {
      await this.log.lock(userId);
      const keys = await this.findKeys(userId, bookId);
      const stored = await this.findStored(userId, bookId);

      await this.log.write(userId, keys, (states, clock) =>
        reconcileReadings(bookId, states, stored, createStamp(clock, preferredStamp)),
      );
    }
  }

  async record(userId: string, change: ReadingState): Promise<void> {
    await this.log.write(userId, [change.key], (states, clock) => {
      const current = states.get(change.key);
      clock.observe(Hlc.fromString(change.hlc));

      return [current && current.hlc >= change.hlc ? current : change];
    });
  }

  async find(userId: string, key: string): Promise<ReadingState | undefined> {
    return (await this.log.find(userId, [key])).get(key);
  }

  private async findKeys(userId: string, bookId: string): Promise<string[]> {
    const rows = await this.uow.db
      .selectFrom('syncEntry')
      .select('key')
      .where('userId', '=', userId)
      .where(({ eb, or }) =>
        or([
          eb('key', 'like', `${createReadingKeyPrefix(bookId)}%`),
          eb('key', '=', createRatingKey(bookId)),
        ]),
      )
      .execute();

    return rows.map(({ key }) => key);
  }

  private async findStored(userId: string, bookId: string) {
    const readings = await this.uow.db
      .selectFrom('reading')
      .select([
        'id',
        'isFinished',
        sql<string | null>`started_on::text`.as('startedOn'),
        sql<string | null>`finished_on::text`.as('finishedOn'),
        'page',
        'pages',
      ])
      .where('userId', '=', userId)
      .where('bookId', '=', bookId)
      .execute();
    const rating = await this.uow.db
      .selectFrom('rating')
      .select('stars')
      .where('userId', '=', userId)
      .where('bookId', '=', bookId)
      .executeTakeFirst();
    const stored = new Map<string, NonNullable<ReadingState['value']>>(
      readings.map(({ id, ...dates }) => [createReadingKey(bookId, id), toReadingDates(dates)]),
    );

    if (rating) {
      stored.set(createRatingKey(bookId), rating.stars);
    }

    return stored;
  }
}
