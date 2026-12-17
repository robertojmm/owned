import type { PendingBook } from './types';

export interface PendingBooksApi {
  findBookId(isbn: string): Promise<string | undefined>;
  complete(book: PendingBook, bookId: string): Promise<void>;
}

export interface Completion {
  completed: number;
  unknownIsbns: string[];
}

export async function completePendingBooks(
  books: readonly PendingBook[],
  api: PendingBooksApi,
): Promise<Completion> {
  const unknownIsbns: string[] = [];
  let completed = 0;

  for (const book of books) {
    try {
      const bookId = await api.findBookId(book.isbn);

      if (bookId) {
        await api.complete(book, bookId);
        completed++;
      } else {
        unknownIsbns.push(book.isbn);
      }
    } catch {
      break;
    }
  }

  return { completed, unknownIsbns };
}
