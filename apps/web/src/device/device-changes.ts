import { liveQuery } from 'dexie';

import { Uuid } from '@owned/domain-driven-design-domain';
import { type DeviceOperation, Hlc, HybridClock, isReadingChange } from '@owned/sync-protocol';

import type { NewChange } from '../collection/types';
import type { NewReadingChange } from '../reading/types';
import type { DeviceChange, DeviceDatabase, DeviceState } from './device-database';

export const CLOCK_ERROR_IN_MS = 60_000;

export type NewDeviceChange = NewChange | NewReadingChange;

export interface PushResult {
  id: string;
  status: 'accepted' | 'superseded' | 'rejected';
  reason?: string;
}

export class DeviceChanges {
  constructor(
    private readonly database: DeviceDatabase,
    private readonly now: () => number = Date.now,
  ) {}

  async add(userId: string, changes: readonly NewDeviceChange[]): Promise<void> {
    await this.write(userId, async state => {
      const clock = this.startClock(state, state.latestStamp);

      await this.database.changes.bulkAdd(
        changes.map(change => ({
          ...change,
          id: Uuid.generate().toPrimitives(),
          hlc: clock.tick().toPrimitives(),
          userId,
          status: 'pending',
        })),
      );

      return { latestStamp: clock.latestSeen?.toPrimitives() };
    });
  }

  async findAll(userId: string): Promise<DeviceChange[]> {
    const changes = await this.database.changes.where('userId').equals(userId).toArray();

    return changes.sort((one, other) => (one.hlc < other.hlc ? -1 : 1));
  }

  async find(userId: string, status: DeviceChange['status']): Promise<DeviceChange[]> {
    return (await this.findAll(userId)).filter(change => change.status === status);
  }

  watch(userId: string, onChange: (changes: DeviceChange[]) => void): () => void {
    const subscription = liveQuery(() => this.findAll(userId)).subscribe(onChange, console.error);

    return () => subscription.unsubscribe();
  }

  async settle(
    userId: string,
    results: readonly PushResult[],
    serverTime: number,
  ): Promise<{ isClockAhead: boolean }> {
    const isClockAhead = results.some(({ reason }) => reason === 'clock-ahead');
    const difference = serverTime - this.now();
    const clockOffset = Math.abs(difference) > CLOCK_ERROR_IN_MS ? difference : 0;

    await this.write(userId, async state => {
      for (const { id, status, reason } of results) {
        if (reason !== 'clock-ahead') {
          await this.database.changes.update(id, {
            status: status === 'rejected' ? 'rejected' : 'accepted',
            reason,
          });
        }
      }

      return {
        clockOffset,
        ...(isClockAhead && {
          latestStamp: await this.stampAgain({ ...state, clockOffset }, serverTime),
        }),
      };
    });

    return { isClockAhead };
  }

  async observe(userId: string, stamps: readonly string[]): Promise<void> {
    await this.write(userId, async ({ latestSeen, latestStamp }) => ({
      latestSeen: latestOf([latestSeen, ...stamps]),
      latestStamp: latestOf([latestStamp, ...stamps]),
    }));
  }

  async getCursor(userId: string): Promise<number> {
    return (await this.database.states.get(userId))?.cursor ?? 0;
  }

  async confirm(userId: string, ids: string[], cursor: number): Promise<void> {
    await this.write(userId, async () => {
      await this.database.changes.bulkDelete(ids);

      return { cursor };
    });
  }

  async forgetRejected(userId: string): Promise<void> {
    const rejected = await this.find(userId, 'rejected');

    await this.database.changes.bulkDelete(rejected.map(({ id }) => id));
  }

  async forget(userId: string): Promise<void> {
    const { changes, states } = this.database;

    await this.database.transaction('rw', changes, states, async () => {
      await changes.where('userId').equals(userId).delete();
      await states.delete(userId);
    });
  }

  private write(
    userId: string,
    change: (state: DeviceState) => Promise<Partial<DeviceState>>,
  ): Promise<void> {
    const { changes, states } = this.database;

    return this.database.transaction('rw', changes, states, async () => {
      const state = (await states.get(userId)) ?? {
        userId,
        deviceId: Uuid.generate().toPrimitives(),
        clockOffset: 0,
        cursor: 0,
      };

      await states.put({ ...state, ...(await change(state)) });
    });
  }

  private async stampAgain(state: DeviceState, serverTime: number): Promise<string | undefined> {
    const clock = this.startClock(state, state.latestSeen);

    for (const { id, hlc } of await this.find(state.userId, 'pending')) {
      if (Hlc.fromString(hlc).isAheadOf(serverTime, 0)) {
        await this.database.changes.update(id, { hlc: clock.tick().toPrimitives() });
      } else {
        clock.observe(Hlc.fromString(hlc));
      }
    }

    return clock.latestSeen?.toPrimitives();
  }

  private startClock({ deviceId, clockOffset }: DeviceState, latest?: string): HybridClock {
    return new HybridClock(
      Uuid.fromString(deviceId),
      () => this.now() + clockOffset,
      latest ? Hlc.fromString(latest) : undefined,
    );
  }
}

export function toOperation(change: DeviceChange): DeviceOperation {
  if (isReadingChange(change)) {
    const { userId, status, reason, book, ...operation } = change;

    return operation;
  }

  const { id, type, list, bookId, isbn, label, hlc } = change;

  return { id, type, list, bookId, isbn, label, hlc };
}

function latestOf(stamps: readonly (string | undefined)[]): string | undefined {
  return stamps.reduce((latest, stamp) => (stamp && (!latest || stamp > latest) ? stamp : latest));
}
