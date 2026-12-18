import type { Nullish } from '@owned/custom-types';
import type { EntryLabel, EntryState, Register } from '@owned/sync-protocol';

export interface StoredEntry {
  bookId?: Nullish<string>;
  label?: Nullish<EntryLabel>;
}

type Stamp = (previous: Nullish<string>) => string;

export function reconcileEntry(
  { key, list, isbn }: Pick<EntryState, 'key' | 'list' | 'isbn'>,
  current: Nullish<EntryState>,
  stored: Nullish<StoredEntry>,
  stamp: Stamp,
): EntryState | undefined {
  if (!current && !stored) {
    return undefined;
  }

  const isKept = update(current?.isKept, stored !== undefined, stamp);
  const bookId = stored?.bookId ? update(current?.bookId, stored.bookId, stamp) : current?.bookId;
  const label = stored?.label ? update(current?.label, stored.label, stamp) : current?.label;

  if (
    current &&
    isKept === current.isKept &&
    bookId === current.bookId &&
    label === current.label
  ) {
    return current;
  }

  return {
    key,
    list,
    ...(isbn && { isbn }),
    isKept,
    ...(bookId && { bookId }),
    ...(label && { label }),
  };
}

function update<Value>(
  register: Nullish<Register<Value>>,
  value: Value,
  stamp: Stamp,
): Register<Value> {
  return register && isSame(register.value, value)
    ? register
    : { value, hlc: stamp(register?.hlc) };
}

function isSame(one: unknown, other: unknown): boolean {
  return toText(one) === toText(other);
}

function toText(value: unknown): string {
  return JSON.stringify(value && typeof value === 'object' ? Object.entries(value).sort() : value);
}
