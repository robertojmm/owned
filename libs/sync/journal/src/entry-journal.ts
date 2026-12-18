import type { Nullish } from '@owned/custom-types';
import type { Database } from '@owned/database';
import type { Clock } from '@owned/domain-driven-design-application';
import { Uuid } from '@owned/domain-driven-design-domain';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import {
  createEntryKey,
  type EntryLabel,
  type EntryList,
  type EntryState,
  Hlc,
  HybridClock,
  mergeEntry,
} from '@owned/sync-protocol';

import { reconcileEntry, type StoredEntry } from './reconcile-entry';

export const SERVER_DEVICE_ID = Uuid.fromString('5e7e7e7e-0000-4000-8000-000000000000');

const TABLES = { owned: 'ownedBook', wanted: 'wantedBook' } as const;

interface KeptReference {
  bookId?: string | null;
  isbn?: string | null;
}

interface TouchedEntry {
  list: EntryList;
  bookId?: string;
  isbn?: string;
}

type TouchedByUser = Map<string, Map<string, TouchedEntry>>;

export class EntryJournal {
  readonly #touched = new WeakMap<object, TouchedByUser>();

  constructor(
    private readonly uow: KyselyUnitOfWork<Database>,
    private readonly clock: Clock,
  ) {}

  touch(userId: string, list: EntryList, reference: KeptReference): void {
    const bookId = reference.bookId ?? undefined;
    const isbn = reference.isbn ?? undefined;
    const transaction = this.uow.db;
    let users = this.#touched.get(transaction);

    if (!users) {
      users = new Map();
      this.#touched.set(transaction, users);
      this.uow.beforeCommit(() => this.flush());
    }

    const entries = users.get(userId) ?? new Map<string, TouchedEntry>();
    entries.set(createEntryKey(list, { bookId, isbn }), {
      list,
      bookId,
      isbn,
    });
    users.set(userId, entries);
  }

  async flush(stamp?: Nullish<string>): Promise<void> {
    const users = this.#touched.get(this.uow.db);
    const touched = [...(users ?? [])].sort(([one], [other]) => (one < other ? -1 : 1));
    users?.clear();

    for (const [userId, entries] of touched) {
      await this.write(userId, [...entries.keys()], async (states, clock) => {
        const stored = await this.findStored(userId, entries);
        let now: string | undefined;

        return [...entries].map(([key, { list, isbn }]) =>
          reconcileEntry({ key, list, isbn }, states.get(key), stored.get(key), previous => {
            if (stamp && (!previous || stamp > previous)) {
              return stamp;
            }
            now ??= clock.tick().toPrimitives();

            return now;
          }),
        );
      });
    }
  }

  async record(userId: string, change: EntryState): Promise<void> {
    await this.write(userId, [change.key], async (states, clock) => {
      const current = states.get(change.key);
      clock.observe(Hlc.fromString(change.isKept.hlc));

      return [current ? mergeEntry(current, change) : change];
    });
  }

  async lock(userId: string): Promise<{ seq: number; hlc: string | null }> {
    await this.uow.db
      .insertInto('syncState')
      .values({ userId, seq: 0, hlc: null })
      .onConflict(conflict => conflict.column('userId').doNothing())
      .execute();

    return this.uow.db
      .selectFrom('syncState')
      .select(['seq', 'hlc'])
      .where('userId', '=', userId)
      .forUpdate()
      .executeTakeFirstOrThrow();
  }

  async find(userId: string, key: string): Promise<EntryState | undefined> {
    return (await this.findStates(userId, [key])).get(key);
  }

  async findSince(userId: string, seq: number, limit: number) {
    const rows = await this.uow.db
      .selectFrom('syncEntry')
      .select(['seq', 'state'])
      .where('userId', '=', userId)
      .where('seq', '>', seq)
      .orderBy('seq')
      .limit(limit)
      .execute();

    return rows.map(row => ({ seq: row.seq, state: row.state as EntryState }));
  }

  private async write(
    userId: string,
    keys: string[],
    change: (
      states: Map<string, EntryState>,
      clock: HybridClock,
    ) => Promise<(EntryState | undefined)[]>,
  ): Promise<void> {
    const { seq, hlc } = await this.lock(userId);
    const clock = new HybridClock(
      SERVER_DEVICE_ID,
      () => this.clock.now().getTime(),
      hlc ? Hlc.fromString(hlc) : undefined,
    );
    const states = await this.findStates(userId, keys);
    const changed = (await change(states, clock)).filter(
      (state): state is EntryState => state !== undefined && state !== states.get(state.key),
    );

    if (changed.length > 0) {
      await this.uow.db
        .insertInto('syncEntry')
        .values(
          changed.map((state, index) => ({
            userId,
            key: state.key,
            seq: seq + index + 1,
            state: JSON.stringify(state),
          })),
        )
        .onConflict(conflict =>
          conflict.columns(['userId', 'key']).doUpdateSet(({ ref }) => ({
            seq: ref('excluded.seq'),
            state: ref('excluded.state'),
          })),
        )
        .execute();
    }

    await this.uow.db
      .updateTable('syncState')
      .set({ seq: seq + changed.length, hlc: clock.latestSeen?.toPrimitives() ?? null })
      .where('userId', '=', userId)
      .execute();
  }

  private async findStates(userId: string, keys: string[]): Promise<Map<string, EntryState>> {
    const rows = await this.uow.db
      .selectFrom('syncEntry')
      .select(['key', 'state'])
      .where('userId', '=', userId)
      .where('key', 'in', keys)
      .execute();

    return new Map(rows.map(({ key, state }) => [key, state as EntryState]));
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

      for (const { bookId, isbn, labelTitle, labelCoverUrl } of rows) {
        const key = createEntryKey(list, {
          bookId: bookId ?? undefined,
          isbn: isbn ?? undefined,
        });
        const label: EntryLabel | undefined = labelTitle
          ? { title: labelTitle, ...(labelCoverUrl && { coverUrl: labelCoverUrl }) }
          : undefined;

        if (bookId || !stored.has(key)) {
          stored.set(key, { bookId: bookId ?? undefined, label });
        }
      }
    }

    return stored;
  }
}
