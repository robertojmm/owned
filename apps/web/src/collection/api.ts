import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { isReadingChange } from '@owned/sync-protocol';

import { ApiError, getJson, isUnreachable, postJson, withTimeout } from '../api/client';
import { addChanges } from '../device';
import { playSound } from '../sounds/play-sound';
import { useDeviceChanges } from '../sync/use-sync-status';
import { applyChanges } from './apply-changes';
import { checkShelves, findPending, type Shelves } from './check-shelves';
import { refreshCollection, shelfQuery } from './shelf-query';
import { toNewChanges } from './to-new-changes';
import type {
  AddedBook,
  BookToCheck,
  CheckResult,
  CollectionChange,
  Entry,
  PendingBook,
  ShelfList,
} from './types';

const PENDING_REFRESH_IN_MS = 30_000;
const CHECK_TIME_IN_MS = 8_000;

const retryAnswers = (failures: number, error: Error) => error instanceof ApiError && failures < 1;

function useSavedShelves(userId: string) {
  const { data: owned } = useQuery({ ...shelfQuery(userId, 'owned'), enabled: false });
  const { data: wanted } = useQuery({ ...shelfQuery(userId, 'wanted'), enabled: false });

  return useMemo(() => owned && wanted && { owned, wanted }, [owned, wanted]);
}

export function useKeptShelves(userId: string): Shelves | undefined {
  const saved = useSavedShelves(userId);
  const changes = useDeviceChanges(userId);

  return useMemo(() => saved && applyChanges(saved, changes ?? []), [saved, changes]);
}

export function useCheck(userId: string, { bookId, isbn }: BookToCheck) {
  const shelves = useKeptShelves(userId);
  const saved = useSavedShelves(userId);
  const [kept, isChanged] = useMemo(() => {
    const check = shelves && checkShelves(shelves, { bookId, isbn });
    const previous = saved && checkShelves(saved, { bookId, isbn });

    return [check, JSON.stringify(check) !== JSON.stringify(previous)];
  }, [shelves, saved, bookId, isbn]);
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
  const isFromDevice = isChanged || (isError && isUnreachable(error) && Boolean(kept));

  return { data: isFromDevice ? kept : data, isFromDevice, isError, isFetching, refetch };
}

export function useShelf(userId: string, list: ShelfList, isEnabled = true) {
  const { data, isError, isFetching, refetch } = useQuery({
    ...shelfQuery(userId, list),
    retry: retryAnswers,
    enabled: isEnabled,
  });
  const kept = useKeptShelves(userId);

  return { data: data && (kept?.[list] ?? data), isError, isFetching, refetch };
}

export function usePendingBooks(userId: string, isEnabled = true) {
  const shelves = useKeptShelves(userId);
  const hasChanges = useDeviceChanges(userId)?.some(
    change => !isReadingChange(change) && change.status !== 'rejected',
  );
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

  return {
    data: (hasChanges && kept) || (data ?? (isError ? kept : undefined)),
    isError,
    isPending,
    refetch,
  };
}

function toPendingBooks(entries: Entry[], list: PendingBook['list']): PendingBook[] {
  return entries.flatMap(({ id, isbn }) => (isbn ? [{ id, isbn, list }] : []));
}

export function useAddManyBooks(userId: string) {
  const queryClient = useQueryClient();
  const shelves = useKeptShelves(userId);

  return useMutation({
    mutationFn: async ({ list, isbns }: { list: ShelfList; isbns: string[] }) => {
      if (navigator.onLine) {
        const added = await postJson<AddedBook[]>(`collection/${list}-books/bulk`, { isbns });
        await refreshCollection(queryClient, userId).catch(console.error);

        return added;
      }

      const isOwned = (isbn: string) =>
        shelves && checkShelves(shelves, { isbn }).ownership === 'this-edition';
      const type = list === 'owned' ? 'own' : 'want';
      const newIsbns = isbns.filter(isbn => !isOwned(isbn));
      await addChanges(
        userId,
        newIsbns.flatMap(isbn => toNewChanges({ type, isbn }, shelves)),
      );

      return isbns.map(
        (isbn): AddedBook => ({ isbn, status: isOwned(isbn) ? 'already-owned' : 'queued' }),
      );
    },
  });
}

export function useChangeCollection(userId: string) {
  const shelves = useKeptShelves(userId);

  return useMutation({
    mutationFn: async (change: CollectionChange) => {
      const owned = change.type === 'own' ? change : undefined;
      const check =
        owned && shelves
          ? checkShelves(shelves, { bookId: owned.bookId, isbn: owned.isbn })
          : undefined;
      await addChanges(userId, toNewChanges(change, shelves));

      return {
        isWished: Boolean(check?.isWanted),
        wasKept: Boolean(check?.ownedBooks.some(({ isbn }) => isbn === owned?.isbn)),
      };
    },
    onSuccess: ({ isWished, wasKept }, change) => {
      if (change.type === 'own' && !wasKept) {
        playSound(isWished ? 'fulfilled' : 'shelved');
      } else if (change.type === 'disown' || change.type === 'unwant') {
        playSound('removed');
      }
    },
  });
}
