import type { QueryClient } from '@tanstack/react-query';

import { getJson } from '../api/client';
import { shelfKey } from './shelf-key';
import type { ShelfBook, ShelfList } from './types';

export function shelfQuery(userId: string, list: ShelfList) {
  return {
    queryKey: shelfKey(userId, list),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getJson<ShelfBook[]>(`collection/${list}-books`, signal),
    gcTime: Number.POSITIVE_INFINITY,
  };
}

export async function refreshCollection(queryClient: QueryClient, userId: string): Promise<void> {
  const shelves = ['collection', userId, 'shelf'];

  await queryClient.invalidateQueries({
    predicate: ({ queryKey: [scope, user, name] }) =>
      scope === 'collection' && user === userId && name !== 'shelf',
  });
  await queryClient.cancelQueries({ queryKey: shelves });
  await Promise.all(
    (['owned', 'wanted'] as const).map(list =>
      queryClient.fetchQuery({ ...shelfQuery(userId, list), staleTime: 0 }),
    ),
  );
}
