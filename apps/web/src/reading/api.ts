import { useMutation, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import type { ReadingChange } from '@owned/sync-protocol';

import { ApiError, getJson } from '../api/client';
import { useKeptShelves } from '../collection/api';
import { addChanges } from '../device';
import { useDeviceChanges } from '../sync/use-sync-status';
import { applyReadingChanges } from './apply-reading-changes';
import { readingsQuery } from './readings-query';
import { toNewReadingChange } from './to-new-reading-change';
import type { ReadingStats } from './types';

export function useReadings(userId: string, isEnabled = true) {
  const { data, isError, isFetching, refetch } = useQuery({
    ...readingsQuery(userId),
    retry: (failures, error) => error instanceof ApiError && failures < 1,
    enabled: isEnabled,
  });
  const changes = useDeviceChanges(userId);
  const books = useMemo(() => data && applyReadingChanges(data, changes ?? []), [data, changes]);

  return { data: books, isError, isFetching, refetch };
}

export function useChangeReading(userId: string) {
  const { data: books } = useReadings(userId, false);
  const shelves = useKeptShelves(userId);

  return useMutation({
    mutationFn: async (change: ReadingChange) =>
      addChanges(userId, [toNewReadingChange(change, books ?? [], shelves, new Date())]),
  });
}

export function useReadingStats(userId: string, bookId: string) {
  return useQuery({
    queryKey: ['reading', userId, 'stats', bookId],
    queryFn: ({ signal }) => getJson<ReadingStats>(`reading/books/${bookId}/stats`, signal),
    retry: false,
  });
}
