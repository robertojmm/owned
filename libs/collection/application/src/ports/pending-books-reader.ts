import type { Isbn, UserId } from '@owned/shared-kernel';

export abstract class PendingBooksReader {
  abstract findIsbns(): Promise<Isbn[]>;
  abstract findReaders(isbn: Isbn): Promise<UserId[]>;
}
