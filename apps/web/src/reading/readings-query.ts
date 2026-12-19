import type { QueryClient } from '@tanstack/react-query';

import { getJson } from '../api/client';
import { readingsKey } from './readings-key';
import type { BookReadings } from './types';

export function readingsQuery(userId: string) {
  return {
    queryKey: readingsKey(userId),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getJson<BookReadings[]>('reading/books', signal),
    gcTime: Number.POSITIVE_INFINITY,
  };
}

export async function refreshReadings(queryClient: QueryClient, userId: string): Promise<void> {
  await queryClient.invalidateQueries({
    predicate: ({ queryKey: [scope, user, name] }) =>
      scope === 'reading' && user === userId && name !== 'books',
  });
  await queryClient.cancelQueries({ queryKey: readingsKey(userId) });
  await queryClient.fetchQuery({ ...readingsQuery(userId), staleTime: 0 });
}
