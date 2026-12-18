import type { BookReference } from '../value-objects/book-reference.value-object';

export type EntryList = 'owned' | 'wanted';

export function createEntryKey(list: EntryList, reference: BookReference): string {
  return `${list}:${reference.key}`;
}
