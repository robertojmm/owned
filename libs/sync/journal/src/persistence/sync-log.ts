import type { Database } from '@owned/database';
import type { Clock } from '@owned/domain-driven-design-application';
import { Uuid } from '@owned/domain-driven-design-domain';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { Hlc, HybridClock } from '@owned/sync-protocol';

export const SERVER_DEVICE_ID = Uuid.fromString('5e7e7e7e-0000-4000-8000-000000000000');

export class SyncLog<State extends { key: string }> {
  constructor(
    private readonly uow: KyselyUnitOfWork<Database>,
    private readonly clock: Clock,
  ) {}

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

  async find(userId: string, keys: string[]): Promise<Map<string, State>> {
    if (keys.length === 0) {
      return new Map();
    }

    const rows = await this.uow.db
      .selectFrom('syncEntry')
      .select(['key', 'state'])
      .where('userId', '=', userId)
      .where('key', 'in', keys)
      .execute();

    return new Map(rows.map(({ key, state }) => [key, state as State]));
  }

  async findSince(
    userId: string,
    seq: number,
    limit: number,
  ): Promise<{ seq: number; state: State }[]> {
    const rows = await this.uow.db
      .selectFrom('syncEntry')
      .select(['seq', 'state'])
      .where('userId', '=', userId)
      .where('seq', '>', seq)
      .orderBy('seq')
      .limit(limit)
      .execute();

    return rows.map(row => ({ seq: row.seq, state: row.state as State }));
  }

  async write(
    userId: string,
    keys: string[],
    change: (
      states: Map<string, State>,
      clock: HybridClock,
    ) => Promise<(State | undefined)[]> | (State | undefined)[],
  ): Promise<void> {
    const { seq, hlc } = await this.lock(userId);
    const clock = new HybridClock(
      SERVER_DEVICE_ID,
      () => this.clock.now().getTime(),
      hlc ? Hlc.fromString(hlc) : undefined,
    );
    const states = await this.find(userId, keys);
    const changed = (await change(states, clock)).filter(
      (state): state is State => state !== undefined && state !== states.get(state.key),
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
}
