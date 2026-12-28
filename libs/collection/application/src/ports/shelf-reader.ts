import type { Nullish } from '@owned/custom-types';
import type { UserId } from '@owned/shared-kernel';

export type ShelfList = 'owned' | 'wanted';

export interface ShelfEntry {
  id: string;
  addedAt: Date;
  isbn: Nullish<string>;
  formats?: Nullish<readonly string[]>;
  label: Nullish<{ title: string; coverUrl: Nullish<string> }>;
  book: Nullish<{ id: string; title: string; authors: readonly string[]; isManual: boolean }>;
  edition: Nullish<{
    title: string;
    publisher: Nullish<string>;
    publishedYear: Nullish<number>;
    coverUrl: Nullish<string>;
  }>;
}

export abstract class ShelfReader {
  abstract findNewestFirst(list: ShelfList, userId: UserId): Promise<ShelfEntry[]>;
}
