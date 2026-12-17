import { BookReference } from '@owned/collection-domain';
import type { Nullish } from '@owned/custom-types';
import { NotFoundException } from '@owned/domain-driven-design-application';
import { BookId, Isbn, UserId } from '@owned/shared-kernel';

import type { BookDirectory } from '../ports/book-directory';

export interface BookInput {
  userId: string;
  bookId: string;
  isbn?: Nullish<string>;
}

export function parseBookInput({ userId, bookId: id, isbn }: BookInput) {
  const bookId = BookId.fromString(id);

  return {
    userId: UserId.fromString(userId),
    bookId,
    reference: new BookReference({ bookId, isbn: isbn ? Isbn.fromString(isbn) : undefined }),
  };
}

export async function ensureIsKnown(
  directory: BookDirectory,
  reference: BookReference,
): Promise<void> {
  if (await directory.isKnown(reference)) {
    return;
  }

  const { bookId, isbn } = reference.toPrimitives();

  throw new NotFoundException('Book', [bookId, isbn].filter(Boolean).join(', '));
}
