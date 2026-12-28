import { PGlite } from '@electric-sql/pglite';
import { CamelCasePlugin, Kysely, PGliteDialect } from 'kysely';

import { AddOwnedBookUseCase, AddWantedBookUseCase } from '@owned/collection-application';
import { KyselyBookDirectory, KyselyCollectionRepository } from '@owned/collection-infrastructure';
import { type Database, runMigrations } from '@owned/database';
import { Uuid } from '@owned/domain-driven-design-domain';
import { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import {
  RateBookUseCase,
  RemoveRatingUseCase,
  RemoveReadingUseCase,
  SaveReadingUseCase,
} from '@owned/reading-application';
import { KyselyOwnedBooks, KyselyReadingRepository } from '@owned/reading-infrastructure';
import { EntryJournal, ReadingJournal, SyncLog } from '@owned/sync-journal';
import {
  type EntryReference,
  type EntryStates,
  Hlc,
  HybridClock,
  mergeEntries,
  type Operation,
  toEntryState,
} from '@owned/sync-protocol';

import { PullEntriesQuery } from '../queries/pull-entries.query';
import { EntryOperations } from '../services/entry-operations';
import { ReadingOperations } from '../services/reading-operations';
import { type OperationResult, PushOperationsUseCase } from '../use-cases/push-operations.use-case';

export const DUNE = '11111111-1111-4111-8111-111111111111';
export const FAHRENHEIT = '22222222-2222-4222-8222-222222222222';
export const PAPERBACK = '9788466356961';
export const OLD_PAPERBACK = '9788497596671';
export const FAHRENHEIT_POCKET = '9788491677161';
export const UNKNOWN_ISBN = '9788468471525';

export async function setUpSync() {
  const db = new Kysely<Database>({
    dialect: new PGliteDialect({ pglite: await PGlite.create() }),
    plugins: [new CamelCasePlugin()],
  });
  await runMigrations(db, { log() {} });

  const time = { now: 1_000_000_000 };
  const clock = { now: () => new Date(time.now) };
  const uow = new KyselyUnitOfWork(db);
  const journal = new EntryJournal(uow, clock);
  const collection = new KyselyCollectionRepository(uow, journal);
  const directory = new KyselyBookDirectory(uow);
  const requested: string[] = [];
  const identification = {
    request: async (isbns: readonly { toPrimitives(): string }[]) => {
      requested.push(...isbns.map(isbn => isbn.toPrimitives()));
    },
  };
  const addOwnedBook = new AddOwnedBookUseCase(collection, directory, uow, identification);
  const addWantedBook = new AddWantedBookUseCase(collection, directory, uow, identification);
  const readingJournal = new ReadingJournal(uow, clock);
  const readings = new KyselyReadingRepository(uow, readingJournal);
  const ownedBooks = new KyselyOwnedBooks(uow);
  const saveReading = new SaveReadingUseCase(readings, ownedBooks, uow, clock);

  return {
    db,
    time,
    uow,
    journal,
    collection,
    requested,
    addOwnedBook,
    addWantedBook,
    saveReading,
    readings,
    push: new PushOperationsUseCase(
      new EntryOperations(addOwnedBook, addWantedBook, collection, directory, journal),
      new ReadingOperations(
        saveReading,
        new RemoveReadingUseCase(readings, uow),
        new RateBookUseCase(readings, ownedBooks, uow),
        new RemoveRatingUseCase(readings, uow),
        readingJournal,
      ),
      journal,
      uow,
      clock,
    ),
    pull: new PullEntriesQuery(new SyncLog(uow, clock), 3),
  };
}

export type SyncSetup = Awaited<ReturnType<typeof setUpSync>>;

export async function addUser(db: Kysely<Database>, id: string): Promise<void> {
  await db
    .insertInto('user')
    .values({
      id,
      name: id,
      email: `${id}@no-email.invalid`,
      emailVerified: false,
      role: 'reader',
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .execute();
}

export async function addBook(
  db: Kysely<Database>,
  id: string,
  title: string,
  isbns: string[],
): Promise<void> {
  await db.insertInto('book').values({ id, title, authors: [] }).execute();

  for (const isbn of isbns) {
    await db
      .insertInto('edition')
      .values({
        isbn,
        bookId: id,
        title,
        subtitle: null,
        publisher: null,
        publishedYear: null,
        language: null,
        coverUrl: null,
      })
      .execute();
  }
}

export class TestDevice {
  pending: Operation[] = [];
  confirmed: EntryStates = new Map();
  private readonly accepted = new Set<string>();
  private cursor = 0;
  private changeCount = 0;
  private readonly clock: HybridClock;

  constructor(
    private readonly sync: SyncSetup,
    private readonly userId: string,
    private readonly id: Uuid,
    skew = 0,
  ) {
    this.clock = new HybridClock(id, () => sync.time.now + skew);
  }

  get entries(): EntryStates {
    return mergeEntries(this.confirmed, this.pending.map(toEntryState));
  }

  get kept(): string[] {
    return [...this.entries.values()]
      .filter(({ isKept }) => isKept.value)
      .map(({ key }) => key)
      .sort();
  }

  change(
    type: Operation['type'],
    list: Operation['list'],
    reference: EntryReference & Pick<Operation, 'formats'>,
  ): Operation {
    const operation: Operation = {
      id: Uuid.derive(this.id, String(this.changeCount++)).toPrimitives(),
      type,
      list,
      ...reference,
      hlc: this.clock.tick().toPrimitives(),
    };
    this.pending.push(operation);

    return operation;
  }

  async push(isAnswerLost = false): Promise<OperationResult[]> {
    const operations = this.pending.filter(({ id }) => !this.accepted.has(id));

    if (operations.length === 0) {
      return [];
    }

    const { results } = await this.sync.push.execute({ userId: this.userId, operations });

    if (!isAnswerLost) {
      for (const { id } of results.filter(isAccepted)) {
        this.accepted.add(id);
      }
      this.pending = this.pending.filter(({ id }) => this.accepted.has(id));
    }

    return results;
  }

  async pull(): Promise<void> {
    let hasMore = true;

    while (hasMore) {
      const page = await this.sync.pull.execute({ userId: this.userId, since: this.cursor });

      for (const { isKept } of page.entries) {
        this.clock.observe(Hlc.fromString(isKept.hlc));
      }
      this.confirmed = mergeEntries(this.confirmed, page.entries);
      this.cursor = page.cursor;
      hasMore = page.hasMore;
    }
    this.pending = this.pending.filter(({ id }) => !this.accepted.has(id));
  }
}

function isAccepted({ status }: OperationResult): boolean {
  return status === 'accepted';
}
