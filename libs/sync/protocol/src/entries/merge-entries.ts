import type { Nullish } from '@owned/custom-types';
import { invariant } from '@owned/domain-driven-design-domain';

import type { EntryState, Register } from './entry-state';

export type EntryStates = ReadonlyMap<string, EntryState>;

export function mergeEntry(one: EntryState, other: EntryState): EntryState {
  invariant(`Cannot merge '${one.key}' with '${other.key}'`, one.key === other.key);

  const bookId = latestOf(one.bookId, other.bookId);
  const label = latestOf(one.label, other.label);
  const formats = latestOf(one.formats, other.formats);

  return {
    key: one.key,
    list: one.list,
    ...(one.isbn && { isbn: one.isbn }),
    isKept: latest(one.isKept, other.isKept),
    ...(bookId && { bookId }),
    ...(label && { label }),
    ...(formats && { formats }),
  };
}

export function mergeEntries(entries: EntryStates, changes: Iterable<EntryState>): EntryStates {
  const merged = new Map(entries);

  for (const change of changes) {
    const current = merged.get(change.key);
    merged.set(change.key, current ? mergeEntry(current, change) : change);
  }

  return merged;
}

function latestOf<Value>(
  one: Nullish<Register<Value>>,
  other: Nullish<Register<Value>>,
): Nullish<Register<Value>> {
  return one && other ? latest(one, other) : (one ?? other);
}

function latest<Value>(one: Register<Value>, other: Register<Value>): Register<Value> {
  if (one.hlc !== other.hlc) {
    return one.hlc > other.hlc ? one : other;
  }

  return JSON.stringify(one.value) >= JSON.stringify(other.value) ? one : other;
}
