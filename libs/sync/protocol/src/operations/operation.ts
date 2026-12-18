import type { Nullish } from '@owned/custom-types';
import { BookId, Isbn } from '@owned/shared-kernel';

import { createEntryKey, type EntryList, type EntryReference } from '../entries/entry-key';
import type { EntryLabel, EntryState } from '../entries/entry-state';
import { Hlc } from '../value-objects/hlc.value-object';

export interface Operation extends EntryReference {
  id: string;
  type: 'add' | 'remove';
  list: EntryList;
  label?: Nullish<EntryLabel>;
  hlc: string;
}

export function toEntryState(operation: Operation): EntryState {
  const { type, list, bookId, isbn, label } = operation;
  const hlc = Hlc.fromString(operation.hlc).toPrimitives();

  return {
    key: createEntryKey(list, operation),
    list,
    ...(isbn && { isbn: Isbn.fromString(isbn).toPrimitives() }),
    isKept: { value: type === 'add', hlc },
    ...(bookId && { bookId: { value: BookId.fromString(bookId).toPrimitives(), hlc } }),
    ...(label && {
      label: {
        value: { title: label.title, ...(label.coverUrl && { coverUrl: label.coverUrl }) },
        hlc,
      },
    }),
  };
}
