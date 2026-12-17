import type { OwnedBook, WantedBook } from '@owned/collection-domain';
import type { Nullish } from '@owned/custom-types';

export interface EntryView {
  id: string;
  isbn: Nullish<string>;
}

export function toEntryView({ id, reference }: OwnedBook | WantedBook): EntryView {
  return { id: id.toPrimitives(), isbn: reference.toPrimitives().isbn };
}
