import type { ShelfList } from './types';

export function shelfKey(userId: string, list: ShelfList) {
  return ['collection', userId, 'shelf', list] as const;
}
