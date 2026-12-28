import type { Format } from '@owned/collection-domain';
import type { Nullish } from '@owned/custom-types';
import type { EntryLabel, EntryState, Register } from '@owned/sync-protocol';

import type { Stamp } from './create-stamp';

export interface StoredEntry {
  bookId?: Nullish<string>;
  label?: Nullish<EntryLabel>;
  formats?: Nullish<Format[]>;
}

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
  const formats =
    stored?.formats && (current?.formats || !isPaperOnly(stored.formats))
      ? update(current?.formats, stored.formats, stamp)
      : current?.formats;

  if (
    current &&
    isKept === current.isKept &&
    bookId === current.bookId &&
    label === current.label &&
    formats === current.formats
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
    ...(formats && { formats }),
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

function isPaperOnly(formats: readonly Format[]): boolean {
  return formats.length === 1 && formats[0] === 'paper';
}

export function isSame(one: unknown, other: unknown): boolean {
  return toText(one) === toText(other);
}

function toText(value: unknown): string {
  return JSON.stringify(value && typeof value === 'object' ? Object.entries(value).sort() : value);
}
