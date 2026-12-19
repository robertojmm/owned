import { Query } from '@owned/domain-driven-design-application';
import type { SyncLog } from '@owned/sync-journal';
import type { EntryState, ReadingState } from '@owned/sync-protocol';

export const MAX_ENTRIES_AT_ONCE = 1_000;

export interface PullEntriesInput {
  userId: string;
  since: number;
}

export interface PulledEntries {
  entries: EntryState[];
  readings: ReadingState[];
  cursor: number;
  hasMore: boolean;
}

export class PullEntriesQuery extends Query<PullEntriesInput, PulledEntries> {
  constructor(
    private readonly log: SyncLog<EntryState | ReadingState>,
    private readonly maxEntries = MAX_ENTRIES_AT_ONCE,
  ) {
    super();
  }

  async execute({ userId, since }: PullEntriesInput): Promise<PulledEntries> {
    const found = await this.log.findSince(userId, since, this.maxEntries + 1);
    const page = found.slice(0, this.maxEntries);
    const states = page.map(({ state }) => state);

    return {
      entries: states.filter(state => 'list' in state),
      readings: states.filter((state): state is ReadingState => !('list' in state)),
      cursor: page.at(-1)?.seq ?? since,
      hasMore: found.length > page.length,
    };
  }
}
