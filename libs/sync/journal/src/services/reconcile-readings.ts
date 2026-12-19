import type { ReadingState } from '@owned/sync-protocol';

import type { Stamp } from './create-stamp';
import { isSame } from './reconcile-entry';

export function reconcileReadings(
  bookId: string,
  current: ReadonlyMap<string, ReadingState>,
  stored: ReadonlyMap<string, NonNullable<ReadingState['value']>>,
  stamp: Stamp,
): ReadingState[] {
  const keys = new Set([...current.keys(), ...stored.keys()]);

  return [...keys].map(key => {
    const state = current.get(key);
    const value = stored.get(key) ?? null;

    return state && isSame(state.value, value)
      ? state
      : { key, bookId, value, hlc: stamp(state?.hlc) };
  });
}
