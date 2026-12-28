import type { DeviceOperation, EntryState, ReadingState } from '@owned/sync-protocol';

import { ApiError } from '../api/client';
import { type DeviceChanges, type PushResult, toOperation } from './device-changes';
import type { DeviceChange } from './device-database';

export const MAX_CHANGES_AT_ONCE = 100;

export interface PushAnswer {
  results: PushResult[];
  serverTime: number;
}

export interface PullAnswer {
  entries: EntryState[];
  readings: ReadingState[];
  cursor: number;
  hasMore: boolean;
}

export interface SyncApi {
  push(operations: DeviceOperation[]): Promise<PushAnswer>;
  pull(since: number): Promise<PullAnswer>;
}

type Lock = (name: string, work: () => Promise<void>) => Promise<void>;

export class Synchroniser {
  private readonly running = new Map<string, { isAskedAgain: boolean; done: Promise<void> }>();

  constructor(
    private readonly changes: DeviceChanges,
    private readonly api: SyncApi,
    private readonly refresh: (userId: string) => Promise<void>,
    private readonly lock: Lock,
  ) {}

  synchronise(userId: string): Promise<void> {
    const current = this.running.get(userId);

    if (current) {
      current.isAskedAgain = true;

      return current.done;
    }

    const run = { isAskedAgain: false, done: Promise.resolve() };
    this.running.set(userId, run);
    run.done = this.repeat(userId, run).finally(() => this.running.delete(userId));

    return run.done;
  }

  private async repeat(userId: string, run: { isAskedAgain: boolean }): Promise<void> {
    run.isAskedAgain = false;

    try {
      await this.lock(`owned:sync:${userId}`, () => this.exchange(userId));
    } catch (error) {
      if (!run.isAskedAgain) {
        throw error;
      }
    }

    if (run.isAskedAgain) {
      await this.repeat(userId, run);
    }
  }

  private async exchange(userId: string): Promise<void> {
    await this.push(userId);

    const since = await this.changes.getCursor(userId);
    const cursor = await this.pull(userId, since);
    const accepted = await this.changes.find(userId, 'accepted');

    if (cursor !== since || accepted.length > 0) {
      await this.refresh(userId);
      await this.changes.confirm(
        userId,
        accepted.map(({ id }) => id),
        cursor,
      );
    }
  }

  private async push(userId: string): Promise<void> {
    let isClockCorrected = false;

    while (true) {
      const pending = await this.changes.find(userId, 'pending');

      if (pending.length === 0) {
        return;
      }

      const { results, serverTime } = await this.send(pending.slice(0, MAX_CHANGES_AT_ONCE));
      const { isClockAhead } = await this.changes.settle(userId, results, serverTime);

      if (isClockAhead && isClockCorrected) {
        return;
      }
      isClockCorrected ||= isClockAhead;
    }
  }

  private async send(changes: DeviceChange[]): Promise<PushAnswer> {
    try {
      return await this.api.push(changes.map(toOperation));
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 400) {
        throw error;
      }
      if (changes.length === 1) {
        return {
          results: [{ id: changes[0].id, status: 'rejected', reason: 'invalid' }],
          serverTime: Date.now(),
        };
      }

      return this.send(changes.slice(0, Math.ceil(changes.length / 2)));
    }
  }

  private async pull(userId: string, since: number): Promise<number> {
    let cursor = since;
    let hasMore = true;

    while (hasMore) {
      const page = await this.api.pull(cursor);
      const stamps = page.entries.flatMap(({ isKept, bookId, label, formats }) =>
        [isKept, bookId, label, formats].flatMap(register => register?.hlc ?? []),
      );

      await this.changes.observe(userId, [...stamps, ...page.readings.map(({ hlc }) => hlc)]);
      ({ cursor, hasMore } = page);
    }

    return cursor;
  }
}
