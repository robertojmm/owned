import { useQuery } from '@tanstack/react-query';

import { ApiError } from '../api/client';
import { changesQuery, syncQuery } from '../device';

export function useDeviceChanges(userId: string) {
  return useQuery({ ...changesQuery(userId), enabled: userId !== '' }).data;
}

export function useSyncStatus(userId: string) {
  const changes = useDeviceChanges(userId) ?? [];
  const { error, isFetching, refetch } = useQuery({ ...syncQuery(userId), enabled: false });

  return {
    unsent: changes.filter(({ status }) => status === 'pending'),
    rejected: changes.filter(({ status }) => status === 'rejected'),
    isSignedOut: error instanceof ApiError && error.status === 401,
    hasFailed: error !== null,
    isSending: isFetching,
    send: () => refetch(),
  };
}
