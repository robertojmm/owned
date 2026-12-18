import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { ApiError, getJson, isUnreachable, postJson, remove, withTimeout } from '../api/client';
import { checkShelves, findPending, type Shelves } from './check-shelves';
import { shelfKey } from './shelf-key';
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
const CHECK_TIME_IN_MS = 8_000;

const retryAnswers = (failures: number, error: Error) => error instanceof ApiError && failures < 1;

export type CollectionChange =
  | { type: 'own'; bookId?: string; isbn?: string; label?: BookLabel }
  | { type: 'want'; bookId?: string; isbn?: string; label?: BookLabel }
  | { type: 'disown'; ids: string[] }
  | { type: 'unwant'; ids: string[] };

export function useKeptShelves(userId: string): Shelves | undefined {
  const { data: owned } = useShelf(userId, 'owned', false);
  const { data: wanted } = useShelf(userId, 'wanted', false);

  return useMemo(() => owned && wanted && { owned, wanted }, [owned, wanted]);
}

export function useCheck(userId: string, { bookId, isbn }: BookToCheck) {
  const shelves = useKeptShelves(userId);
  const kept = useMemo(
    () => shelves && checkShelves(shelves, { bookId, isbn }),
    [shelves, bookId, isbn],
  );
  const { data, error, isError, isFetching, refetch } = useQuery({
    queryKey: ['collection', userId, 'check', bookId, isbn],
    queryFn: ({ signal }) =>
      withTimeout(signal, CHECK_TIME_IN_MS, limited =>
        getJson<CheckResult>(
          `collection/check?${new URLSearchParams({ ...(bookId && { bookId }), ...(isbn && { isbn }) })}`,
          limited,
        ),
      ),
    retry: retryAnswers,
  });
  const answer = data ?? (isError && isUnreachable(error) ? kept : undefined);

  return { data: answer, isFromDevice: !data && Boolean(answer), isError, isFetching, refetch };
}

export function useShelf(userId: string, list: ShelfList, isEnabled = true) {
  return useQuery({
    queryKey: shelfKey(userId, list),
    queryFn: ({ signal }) => getJson<ShelfBook[]>(`collection/${list}-books`, signal),
    retry: retryAnswers,
    gcTime: Number.POSITIVE_INFINITY,
    enabled: isEnabled,
  });
}

export function usePendingBooks(userId: string, isEnabled = true) {
  const shelves = useKeptShelves(userId);
  const kept = useMemo(() => shelves && findPending(shelves), [shelves]);
  const { data, isError, isPending, refetch } = useQuery({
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
    retry: retryAnswers,
  });

  return { data: data ?? (isError ? kept : undefined), isError, isPending, refetch };
}

function toPendingBooks(entries: Entry[], list: PendingBook['list']): PendingBook[] {
  return entries.flatMap(({ id, isbn }) => (isbn ? [{ id, isbn, list }] : []));
}

function refreshCollection(queryClient: QueryClient, userId: string) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ['collection', userId] }),
    queryClient.refetchQueries({ queryKey: ['collection', userId, 'shelf'], type: 'inactive' }),
  ]);
}

export function useAddManyBooks(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ list, isbns }: { list: ShelfList; isbns: string[] }) =>
      postJson<AddedBook[]>(`collection/${list}-books/bulk`, { isbns }),
    onSettled: () => refreshCollection(queryClient, userId),
  });
}

export function useChangeCollection(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: changeCollection,
    onSettled: () => refreshCollection(queryClient, userId),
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
