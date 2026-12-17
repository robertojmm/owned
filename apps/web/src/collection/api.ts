import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getJson, postJson, remove } from '../api/client';
import type { BookToCheck, CheckResult } from './types';

export type CollectionChange =
  | { type: 'own'; bookId: string; isbn?: string }
  | { type: 'want'; bookId: string; isbn?: string }
  | { type: 'disown'; ids: string[] }
  | { type: 'unwant'; ids: string[] };

export function useCheck(userId: string, { bookId, isbn }: BookToCheck) {
  return useQuery({
    queryKey: ['collection', userId, 'check', bookId, isbn],
    queryFn: ({ signal }) =>
      getJson<CheckResult>(
        `collection/check?${new URLSearchParams({ bookId, ...(isbn && { isbn }) })}`,
        signal,
      ),
    retry: 1,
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
      return postJson('collection/owned-books', { bookId: change.bookId, isbn: change.isbn });
    case 'want':
      return postJson('collection/wanted-books', { bookId: change.bookId, isbn: change.isbn });
    case 'disown':
      return removeAll('owned-books', change.ids);
    case 'unwant':
      return removeAll('wanted-books', change.ids);
  }
}

async function removeAll(list: 'owned-books' | 'wanted-books', ids: string[]): Promise<void> {
  await Promise.all(ids.map(id => remove(`collection/${list}/${id}`)));
}
