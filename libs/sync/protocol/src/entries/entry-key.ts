import type { Nullish } from '@owned/custom-types';
import { invariant } from '@owned/domain-driven-design-domain';
import { BookId, Isbn } from '@owned/shared-kernel';

export type EntryList = 'owned' | 'wanted';

export interface EntryReference {
  bookId?: Nullish<string>;
  isbn?: Nullish<string>;
}

export function createEntryKey(list: EntryList, { bookId, isbn }: EntryReference): string {
  if (isbn) {
    return `${list}:isbn:${Isbn.fromString(isbn).toPrimitives()}`;
  }

  invariant('An entry needs a book id or an ISBN', bookId);

  return `${list}:book:${BookId.fromString(bookId).toPrimitives()}`;
}
