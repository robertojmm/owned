import type { TFunction } from 'i18next';

import type { ShelfEntry } from './types';

export function describeWish(
  { isbn, publisher, publishedYear }: Omit<ShelfEntry, 'id'>,
  t: TFunction,
): string {
  if (!isbn) {
    return t('shelf.anyEdition');
  }

  const edition = [publisher, publishedYear].filter(Boolean).join(', ');

  return edition ? t('shelf.onlyEdition', { edition }) : t('shelf.onlyIsbn', { isbn });
}
