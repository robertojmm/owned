import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { ApiError, getJson, postJson, remove } from '../api/client';
import type { SharedWishList, WishListShare } from './types';

const shareKey = (userId: string) => ['wish-list-share', userId];

const retryUnreachable = (failures: number, error: Error) =>
  !(error instanceof ApiError && error.status < 500) && failures < 2;

export function useWishListShare(userId: string, isEnabled = true) {
  return useQuery({
    queryKey: shareKey(userId),
    queryFn: ({ signal }) => getJson<WishListShare>('collection/wish-list-share', signal),
    retry: retryUnreachable,
    enabled: isEnabled,
  });
}

export function useChangeWishListShare(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (change: 'share' | 'stop'): Promise<WishListShare> => {
      if (change === 'stop') {
        await remove('collection/wish-list-share');

        return {};
      }

      return postJson<WishListShare>('collection/wish-list-share', {});
    },
    onSuccess: share => queryClient.setQueryData(shareKey(userId), share),
  });
}

export function useSharedWishList(token: string) {
  return useQuery({
    queryKey: ['shared-wish-list', token],
    queryFn: ({ signal }) =>
      getJson<SharedWishList>(`shared-wish-lists/${encodeURIComponent(token)}`, signal),
    retry: retryUnreachable,
    staleTime: 0,
  });
}
