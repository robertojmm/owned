import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { ApiError, getJson, putJson, remove } from '../api/client';
import type { Activity, ActivityPage, Discovery, FollowStatus, Follows } from './types';

const statusKey = (username: string) => ['social', 'status', username.toLowerCase()];

const retryUnreachable = (failures: number, error: Error) =>
  !(error instanceof ApiError && error.status < 500) && failures < 2;

export function useFollowStatus(username: string) {
  return useQuery({
    queryKey: statusKey(username),
    queryFn: ({ signal }) =>
      getJson<FollowStatus>(`social/readers/${encodeURIComponent(username)}/follow`, signal),
    retry: retryUnreachable,
  });
}

export function useFollow(username: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (isFollowing: boolean) => {
      const path = `social/readers/${encodeURIComponent(username)}/follow`;

      return isFollowing ? putJson(path, {}) : remove(path);
    },
    onMutate: async isFollowing => {
      await queryClient.cancelQueries({ queryKey: statusKey(username) });
      const previous = queryClient.getQueryData<FollowStatus>(statusKey(username));

      if (previous) {
        queryClient.setQueryData<FollowStatus>(statusKey(username), {
          ...previous,
          isFollowing,
          followerCount:
            previous.followerCount +
            (isFollowing === previous.isFollowing ? 0 : isFollowing ? 1 : -1),
        });
      }

      return { previous };
    },
    onError: (_, __, context) => queryClient.setQueryData(statusKey(username), context?.previous),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: statusKey(username) }),
        queryClient.invalidateQueries({ queryKey: ['social', 'follows'] }),
        queryClient.invalidateQueries({ queryKey: ['social', 'activity'] }),
      ]),
  });
}

export function useFollows(enabled = true) {
  return useQuery({
    enabled,
    queryKey: ['social', 'follows'],
    queryFn: ({ signal }) => getJson<Follows>('social/follows', signal),
    retry: retryUnreachable,
  });
}

export function useFollowedActivity() {
  return useInfiniteQuery({
    queryKey: ['social', 'activity', 'followed'],
    queryFn: ({ pageParam, signal }) =>
      getJson<ActivityPage>(
        `social/activity/followed${pageParam ? `?before=${encodeURIComponent(pageParam)}` : ''}`,
        signal,
      ),
    initialPageParam: '',
    getNextPageParam: ({ nextBefore }) => nextBefore,
    retry: retryUnreachable,
    staleTime: 60_000,
  });
}

export function useRecentActivity() {
  return useQuery({
    queryKey: ['social', 'activity', 'recent'],
    queryFn: ({ signal }) => getJson<Activity[]>('social/activity/recent', signal),
    retry: retryUnreachable,
    staleTime: 60_000,
  });
}

export function useDiscovery() {
  return useQuery({
    queryKey: ['social', 'discover'],
    queryFn: ({ signal }) => getJson<Discovery>('social/discover', signal),
    retry: retryUnreachable,
    refetchOnWindowFocus: false,
  });
}
