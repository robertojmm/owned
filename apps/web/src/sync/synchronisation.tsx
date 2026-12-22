import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useSession } from '../auth/auth-client';
import { usePreloadedCovers } from '../books/use-preloaded-covers';
import { sendOnReconnect, syncQuery, watchChanges } from '../device';

const RETRY_TIME_IN_MS = 30_000;

export function Synchronisation() {
  const { data: session } = useSession();
  const userId = session?.user.id ?? '';
  const isEnabled = userId !== '';

  useQuery({
    ...syncQuery(userId),
    enabled: isEnabled,
    refetchInterval: query => (query.state.error && navigator.onLine ? RETRY_TIME_IN_MS : false),
  });
  useEffect(() => (isEnabled ? watchChanges(userId) : undefined), [userId, isEnabled]);
  useEffect(() => (isEnabled ? sendOnReconnect(userId) : undefined), [userId, isEnabled]);

  usePreloadedCovers(userId);

  return null;
}
