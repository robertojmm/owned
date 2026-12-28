import { type Format, OwnedBook, type WantedBook } from '@owned/collection-domain';
import type { Nullish } from '@owned/custom-types';

export interface EntryView {
  id: string;
  isbn: Nullish<string>;
  formats?: Format[];
}

export function toEntryView(entry: OwnedBook | WantedBook): EntryView {
  const { id, reference } = entry;

  return {
    id: id.toPrimitives(),
    isbn: reference.toPrimitives().isbn,
    ...(entry instanceof OwnedBook && { formats: entry.formats.toPrimitives() }),
  };
}
