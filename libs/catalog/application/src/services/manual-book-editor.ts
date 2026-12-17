import type { Nullish } from '@owned/custom-types';
import { NotFoundException } from '@owned/domain-driven-design-application';
import type { BookId, UserId } from '@owned/shared-kernel';

import type { CatalogRepository, KeptManualBook } from '../ports/catalog.repository';

export interface Editor {
  userId: UserId;
  canShare: boolean;
}

export function canEdit({ userId, canShare }: Editor, book: Nullish<KeptManualBook>): boolean {
  if (!book) {
    return false;
  }

  return book.ownerId ? book.ownerId.isEqualTo(userId) : canShare;
}

export async function findEditableBook(
  catalog: CatalogRepository,
  id: BookId,
  editor: Editor,
): Promise<KeptManualBook> {
  const book = await catalog.findManualBook(id);

  if (!book || !canEdit(editor, book)) {
    throw new NotFoundException('Manual book', id.toPrimitives());
  }

  return book;
}
