import { Query } from '@owned/domain-driven-design-application';
import type { EntryJournal } from '@owned/sync-journal';
import type { EntryState } from '@owned/sync-protocol';

export const MAX_ENTRIES_AT_ONCE = 1_000;

export interface PullEntriesInput {
  userId: string;
  since: number;
}

export interface PulledEntries {
  entries: EntryState[];
  cursor: number;
  hasMore: boolean;
}

export class PullEntriesQuery extends Query<PullEntriesInput, PulledEntries> {
  constructor(
    private readonly journal: EntryJournal,
    private readonly maxEntries = MAX_ENTRIES_AT_ONCE,
  ) {
    super();
  }

  async execute({ userId, since }: PullEntriesInput): Promise<PulledEntries> {
    const found = await this.journal.findSince(userId, since, this.maxEntries + 1);
    const page = found.slice(0, this.maxEntries);

    return {
      entries: page.map(({ state }) => state),
      cursor: page.at(-1)?.seq ?? since,
      hasMore: found.length > page.length,
    };
  }
}
