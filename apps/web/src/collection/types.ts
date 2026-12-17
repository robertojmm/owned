export type Ownership = 'this-edition' | 'unknown-edition' | 'another-edition' | 'not-owned';

export interface Entry {
  id: string;
  isbn?: string;
}

export interface CheckResult {
  ownership: Ownership;
  isWanted: boolean;
  ownedBooks: Entry[];
  wantedBooks: Entry[];
}

export interface PendingBook {
  id: string;
  isbn: string;
  list: 'own' | 'want';
}

export type ShelfList = 'owned' | 'wanted';

export type AddedBook =
  | { isbn: string; status: 'added' | 'pending'; id: string }
  | { isbn: string; status: 'already-owned' | 'invalid' };

export interface ShelfEntry {
  id: string;
  isbn?: string;
  publisher?: string;
  publishedYear?: number;
}

export interface ShelfBook {
  bookId?: string;
  title?: string;
  originalTitle?: string;
  authors: string[];
  isManual: boolean;
  coverUrl?: string;
  addedAt: string;
  entries: ShelfEntry[];
}

export interface BookLabel {
  title: string;
  coverUrl?: string;
}

export interface BookToCheck {
  bookId?: string;
  isbn?: string;
}
