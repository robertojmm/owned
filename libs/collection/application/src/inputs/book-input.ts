import { type BookLabel, BookReference } from '@owned/collection-domain';
import type { Nullish } from '@owned/custom-types';
import { NotFoundException } from '@owned/domain-driven-design-application';
import { BookId, Isbn, UserId } from '@owned/shared-kernel';

import type { BookDirectory } from '../ports/book-directory';

export interface BookInput {
  userId: string;
  bookId?: Nullish<string>;
  isbn?: Nullish<string>;
  label?: Nullish<BookLabel>;
}

export function parseBookInput({ userId, bookId, isbn }: BookInput) {
  return {
    userId: UserId.fromString(userId),
    reference: new BookReference({
      bookId: bookId ? BookId.fromString(bookId) : undefined,
      isbn: isbn ? Isbn.fromString(isbn) : undefined,
    }),
  };
}

export async function ensureIsKnown(
  directory: BookDirectory,
  reference: BookReference,
  userId: UserId,
): Promise<void> {
  if (!reference.isIdentified || (await directory.isKnown(reference, userId))) {
    return;
  }

  const { bookId, isbn } = reference.toPrimitives();

  throw new NotFoundException('Book', [bookId, isbn].filter(Boolean).join(', '));
}
