import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { ApiError, getJson, postJson, remove } from '../api/client';
import type { Edition } from '../books/types';
import { completePendingBooks } from './complete-pending-books';
import { toBookRequest } from './to-book-request';
import type {
  BookLabel,
  BookToCheck,
  CheckResult,
  Entry,
  PendingBook,
  ShelfBook,
  ShelfList,
} from './types';

const ONE_MINUTE_IN_MS = 60_000;

export type CollectionChange =
  | { type: 'own'; bookId?: string; isbn?: string; label?: BookLabel }
  | { type: 'want'; bookId?: string; isbn?: string; label?: BookLabel }
  | { type: 'disown'; ids: string[] }
  | { type: 'unwant'; ids: string[] };

export function useCheck(userId: string, { bookId, isbn }: BookToCheck) {
  return useQuery({
    queryKey: ['collection', userId, 'check', bookId, isbn],
    queryFn: ({ signal }) =>
      getJson<CheckResult>(
        `collection/check?${new URLSearchParams({ ...(bookId && { bookId }), ...(isbn && { isbn }) })}`,
        signal,
      ),
    retry: 1,
  });
}

export function useShelf(userId: string, list: ShelfList) {
  return useQuery({
    queryKey: ['collection', userId, 'shelf', list],
    queryFn: ({ signal }) => getJson<ShelfBook[]>(`collection/${list}-books`, signal),
    retry: 1,
  });
}

export function usePendingBooks(userId: string) {
  return useQuery({
    queryKey: ['collection', userId, 'pending'],
    queryFn: async ({ signal }) => {
      const { ownedBooks, wantedBooks } = await getJson<{
        ownedBooks: Entry[];
        wantedBooks: Entry[];
      }>('collection/pending-books', signal);

      return [...toPendingBooks(ownedBooks, 'own'), ...toPendingBooks(wantedBooks, 'want')];
    },
  });
}

export function usePendingCompletion(userId: string, books: readonly PendingBook[]) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: ['pending-completion', userId, books.map(({ id }) => id)],
    queryFn: async () => {
      const completion = await completePendingBooks(books, { findBookId, complete });

      if (completion.completed > 0) {
        await queryClient.invalidateQueries({ queryKey: ['collection', userId] });
      }

      return completion;
    },
    enabled: books.length > 0,
    staleTime: ONE_MINUTE_IN_MS,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

function toPendingBooks(entries: Entry[], list: PendingBook['list']): PendingBook[] {
  return entries.flatMap(({ id, isbn }) => (isbn ? [{ id, isbn, list }] : []));
}

async function findBookId(isbn: string): Promise<string | undefined> {
  try {
    return (await getJson<Edition>(`catalog/editions/${isbn}`)).book.id;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return undefined;
    }

    throw error;
  }
}

async function complete({ id, isbn, list }: PendingBook, bookId: string): Promise<void> {
  try {
    await changeCollection({ type: list, bookId, isbn });
  } catch (error) {
    if (!(list === 'want' && error instanceof ApiError && error.status === 409)) {
      throw error;
    }

    await changeCollection({ type: 'unwant', ids: [id] });
  }
}

export function useChangeCollection(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: changeCollection,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['collection', userId] }),
  });
}

async function changeCollection(change: CollectionChange): Promise<void> {
  switch (change.type) {
    case 'own':
      await postJson('collection/owned-books', toBookRequest(change));
      return;
    case 'want':
      await postJson('collection/wanted-books', toBookRequest(change));
      return;
    case 'disown':
      return removeAll('owned-books', change.ids);
    case 'unwant':
      return removeAll('wanted-books', change.ids);
  }
}

async function removeAll(list: 'owned-books' | 'wanted-books', ids: string[]): Promise<void> {
  await Promise.all(ids.map(id => remove(`collection/${list}/${id}`)));
}
