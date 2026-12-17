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

export interface BookToCheck {
  bookId?: string;
  isbn?: string;
}
