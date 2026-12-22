import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { ApiError, getJson, putJson } from '../api/client';
import { readRememberedProfile, rememberProfile } from './remembered-profile';
import type { PublicProfile, ReaderProfile, YearInReview } from './types';

const profileKey = (userId: string) => ['reader-profile', userId];

const retryUnreachable = (failures: number, error: Error) =>
  !(error instanceof ApiError && error.status < 500) && failures < 2;

export function useReaderProfile(userId: string) {
  return useQuery({
    queryKey: profileKey(userId),
    queryFn: async ({ signal }) => {
      const profile = await getJson<ReaderProfile>('reading/profile', signal);
      rememberProfile(localStorage, userId, profile);

      return profile;
    },
    initialData: () => readRememberedProfile(localStorage, userId),
    initialDataUpdatedAt: 0,
    retry: retryUnreachable,
  });
}

export function useChangeReaderProfile(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (profile: ReaderProfile) => putJson('reading/profile', profile),
    onMutate: async profile => {
      await queryClient.cancelQueries({ queryKey: profileKey(userId) });
      const previous = queryClient.getQueryData<ReaderProfile>(profileKey(userId));
      queryClient.setQueryData(profileKey(userId), profile);

      return { previous };
    },
    onSuccess: (_, profile) => rememberProfile(localStorage, userId, profile),
    onError: (_, __, context) => queryClient.setQueryData(profileKey(userId), context?.previous),
  });
}

export function usePublicProfile(username: string) {
  return useQuery({
    queryKey: ['public-profile', username.toLowerCase()],
    queryFn: ({ signal }) =>
      getJson<PublicProfile>(`readers/${encodeURIComponent(username)}`, signal),
    retry: retryUnreachable,
    staleTime: 0,
  });
}

export function useYearInReview(username: string, year: number) {
  return useQuery({
    queryKey: ['year-in-review', username.toLowerCase(), year],
    queryFn: ({ signal }) =>
      getJson<YearInReview>(`readers/${encodeURIComponent(username)}/years/${year}`, signal),
    retry: retryUnreachable,
  });
}
