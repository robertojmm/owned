import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getJson, postJson, remove } from '../api/client';
import { toBookRequest } from './to-book-request';
import type {
  AddedBook,
  BookLabel,
  BookToCheck,
  CheckResult,
  Entry,
  PendingBook,
  ShelfBook,
  ShelfList,
} from './types';

const PENDING_REFRESH_IN_MS = 30_000;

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

export function useShelf(userId: string, list: ShelfList, isEnabled = true) {
  return useQuery({
    queryKey: ['collection', userId, 'shelf', list],
    queryFn: ({ signal }) => getJson<ShelfBook[]>(`collection/${list}-books`, signal),
    retry: 1,
    enabled: isEnabled,
  });
}

export function usePendingBooks(userId: string, isEnabled = true) {
  return useQuery({
    enabled: isEnabled,
    queryKey: ['collection', userId, 'pending'],
    queryFn: async ({ signal }) => {
      const { ownedBooks, wantedBooks } = await getJson<{
        ownedBooks: Entry[];
        wantedBooks: Entry[];
      }>('collection/pending-books', signal);

      return [...toPendingBooks(ownedBooks, 'own'), ...toPendingBooks(wantedBooks, 'want')];
    },
    refetchInterval: query => (query.state.data?.length ? PENDING_REFRESH_IN_MS : false),
  });
}

function toPendingBooks(entries: Entry[], list: PendingBook['list']): PendingBook[] {
  return entries.flatMap(({ id, isbn }) => (isbn ? [{ id, isbn, list }] : []));
}

export function useAddManyBooks(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ list, isbns }: { list: ShelfList; isbns: string[] }) =>
      postJson<AddedBook[]>(`collection/${list}-books/bulk`, { isbns }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['collection', userId] }),
  });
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
