import { BookReference, createEntryKey, type EntryList, Formats } from '@owned/collection-domain';
import type { Nullish } from '@owned/custom-types';

import type { EntryLabel, EntryState } from '../entries/entry-state';
import { Hlc } from '../value-objects/hlc.value-object';

export interface EntryReference {
  bookId?: Nullish<string>;
  isbn?: Nullish<string>;
}

export interface Operation extends EntryReference {
  id: string;
  type: 'add' | 'remove';
  list: EntryList;
  label?: Nullish<EntryLabel>;
  formats?: Nullish<readonly string[]>;
  hlc: string;
}

export function toEntryState(operation: Operation): EntryState {
  const { type, list, label } = operation;
  const formats =
    type === 'add' && list === 'owned' && operation.formats
      ? Formats.fromPrimitives(operation.formats).toPrimitives()
      : undefined;
  const reference = BookReference.fromPrimitives(operation);
  const { bookId, isbn } = reference.toPrimitives();
  const hlc = Hlc.fromString(operation.hlc).toPrimitives();

  return {
    key: createEntryKey(list, reference),
    list,
    ...(isbn && { isbn }),
    isKept: { value: type === 'add', hlc },
    ...(bookId && { bookId: { value: bookId, hlc } }),
    ...(label && {
      label: {
        value: { title: label.title, ...(label.coverUrl && { coverUrl: label.coverUrl }) },
        hlc,
      },
    }),
    ...(formats && { formats: { value: formats, hlc } }),
  };
}
