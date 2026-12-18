import { Uuid } from '@owned/domain-driven-design-domain';

import type { EntryReference } from '../entries/entry-key';
import type { EntryState } from '../entries/entry-state';
import { type EntryStates, mergeEntries } from '../entries/merge-entries';
import { type Operation, toEntryState } from '../operations/operation';
import { HybridClock } from '../services/hybrid-clock';
import { Hlc } from '../value-objects/hlc.value-object';

type Status = 'accepted' | 'rejected';

const toUuid = (name: string) =>
  Uuid.derive(Uuid.fromString('00000000-0000-4000-8000-000000000000'), name);

export class SimulatedServer {
  entries: EntryStates = new Map();
  readonly accepted: EntryState[] = [];
  private readonly log: string[] = [];
  private readonly processed = new Map<string, Status>();
  private readonly clock: HybridClock;

  constructor(
    now: () => number,
    private readonly isAllowed: (operation: Operation) => boolean,
  ) {
    this.clock = new HybridClock(toUuid('server'), now);
  }

  push(operation: Operation): Status {
    const known = this.processed.get(operation.id);

    if (known) {
      return known;
    }

    const status = this.isAllowed(operation) ? 'accepted' : 'rejected';
    this.processed.set(operation.id, status);

    if (status === 'accepted') {
      this.clock.observe(Hlc.fromString(operation.hlc));
      this.store(toEntryState(operation));
    }

    return status;
  }

  identify(key: string, bookId: string): void {
    const entry = this.entries.get(key);

    if (entry) {
      const identified = { value: bookId, hlc: this.clock.tick().toPrimitives() };
      this.store({ ...entry, bookId: identified });
    }
  }

  pull(since: number): { changes: EntryState[]; cursor: number } {
    const keys = new Set(this.log.slice(since));

    return {
      changes: [...this.entries.values()].filter(({ key }) => keys.has(key)),
      cursor: this.log.length,
    };
  }

  private store(change: EntryState): void {
    this.accepted.push(change);
    this.entries = mergeEntries(this.entries, [change]);
    this.log.push(change.key);
  }
}

export class SimulatedDevice {
  pending: Operation[] = [];
  private confirmed: EntryStates = new Map();
  private cursor = 0;
  private changeCount = 0;
  private readonly clock: HybridClock;

  constructor(
    private readonly name: string,
    now: () => number,
  ) {
    this.clock = new HybridClock(toUuid(name), now);
  }

  get entries(): EntryStates {
    return mergeEntries(this.confirmed, this.pending.map(toEntryState));
  }

  change(type: Operation['type'], list: Operation['list'], reference: EntryReference): string {
    const id = toUuid(`${this.name}:${this.changeCount++}`).toPrimitives();
    this.pending.push({
      id,
      type,
      list,
      ...reference,
      hlc: this.clock.tick().toPrimitives(),
    });

    return id;
  }

  push(server: SimulatedServer, isAnswerLost = false): void {
    const [operation] = this.pending;

    if (!operation) {
      return;
    }

    const status = server.push(operation);

    if (isAnswerLost) {
      return;
    }
    this.pending = this.pending.slice(1);

    if (status === 'accepted') {
      this.confirmed = mergeEntries(this.confirmed, [toEntryState(operation)]);
    }
  }

  pull(server: SimulatedServer): void {
    const { changes, cursor } = server.pull(this.cursor);

    for (const { isKept } of changes) {
      this.clock.observe(Hlc.fromString(isKept.hlc));
    }
    this.confirmed = mergeEntries(this.confirmed, changes);
    this.cursor = cursor;
  }
}
