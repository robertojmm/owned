import { sql } from 'kysely';

import { BookReference, createEntryKey, type EntryList, Formats } from '@owned/collection-domain';
import type { Nullish } from '@owned/custom-types';
import type { Database } from '@owned/database';
import type { Clock } from '@owned/domain-driven-design-application';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { type EntryLabel, type EntryState, Hlc, mergeEntry } from '@owned/sync-protocol';

import { SyncLog } from '../persistence/sync-log';
import { createStamp } from '../services/create-stamp';
import { reconcileEntry, type StoredEntry } from '../services/reconcile-entry';

const TABLES = { owned: 'ownedBook', wanted: 'wantedBook' } as const;

interface TouchedEntry {
  list: EntryList;
  bookId?: string;
  isbn?: string;
}

type TouchedByUser = Map<string, Map<string, TouchedEntry>>;

export class EntryJournal {
  readonly #touched = new WeakMap<object, TouchedByUser>();
  private readonly log: SyncLog<EntryState>;

  constructor(
    private readonly uow: KyselyUnitOfWork<Database>,
    clock: Clock,
  ) {
    this.log = new SyncLog(uow, clock);
  }

  touch(
    userId: string,
    list: EntryList,
    kept: Parameters<typeof BookReference.fromPrimitives>[0],
  ): void {
    const reference = BookReference.fromPrimitives(kept);
    const transaction = this.uow.db;
    let users = this.#touched.get(transaction);

    if (!users) {
      users = new Map();
      this.#touched.set(transaction, users);
      this.uow.beforeCommit(() => this.flush());
    }

    const entries = users.get(userId) ?? new Map<string, TouchedEntry>();
    entries.set(createEntryKey(list, reference), { list, ...reference.toPrimitives() });
    users.set(userId, entries);
  }

  async flush(preferredStamp?: Nullish<string>): Promise<void> {
    const users = this.#touched.get(this.uow.db);
    const touched = [...(users ?? [])].sort(([one], [other]) => (one < other ? -1 : 1));
    users?.clear();

    for (const [userId, entries] of touched) {
      await this.log.write(userId, [...entries.keys()], async (states, clock) => {
        const stored = await this.findStored(userId, entries);
        const stamp = createStamp(clock, preferredStamp);

        return [...entries].map(([key, { list, isbn }]) =>
          reconcileEntry({ key, list, isbn }, states.get(key), stored.get(key), stamp),
        );
      });
    }
  }

  async record(userId: string, change: EntryState): Promise<void> {
    await this.log.write(userId, [change.key], async (states, clock) => {
      const current = states.get(change.key);
      clock.observe(Hlc.fromString(change.isKept.hlc));

      return [current ? mergeEntry(current, change) : change];
    });
  }

  async lock(userId: string): Promise<void> {
    await this.log.lock(userId);
  }

  async find(userId: string, key: string): Promise<EntryState | undefined> {
    return (await this.log.find(userId, [key])).get(key);
  }

  private async findStored(
    userId: string,
    entries: Map<string, TouchedEntry>,
  ): Promise<Map<string, StoredEntry>> {
    const stored = new Map<string, StoredEntry>();

    for (const list of ['owned', 'wanted'] as const) {
      const touched = [...entries.values()].filter(entry => entry.list === list);
      const isbns = touched.flatMap(({ isbn }) => isbn ?? []);
      const bookIds = touched.flatMap(({ isbn, bookId }) => (isbn ? [] : (bookId ?? [])));

      if (touched.length === 0) {
        continue;
      }

      const rows = await this.uow.db
        .selectFrom(TABLES[list])
        .select(['bookId', 'isbn', 'labelTitle', 'labelCoverUrl'])
        .select((list === 'owned' ? sql<string[] | null>`formats` : sql<null>`null`).as('formats'))
        .where('userId', '=', userId)
        .where(({ eb, or, and }) =>
          or([
            ...(isbns.length > 0 ? [eb('isbn', 'in', isbns)] : []),
            ...(bookIds.length > 0
              ? [and([eb('isbn', 'is', null), eb('bookId', 'in', bookIds)])]
              : []),
          ]),
        )
        .execute();

      for (const { bookId, isbn, labelTitle, labelCoverUrl, formats } of rows) {
        const key = createEntryKey(list, BookReference.fromPrimitives({ bookId, isbn }));
        const label: EntryLabel | undefined = labelTitle
          ? { title: labelTitle, ...(labelCoverUrl && { coverUrl: labelCoverUrl }) }
          : undefined;

        stored.set(key, {
          bookId: bookId ?? undefined,
          label,
          formats: formats ? Formats.fromPrimitives(formats).toPrimitives() : undefined,
        });
      }
    }

    return stored;
  }
}
