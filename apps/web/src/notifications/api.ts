import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getJson, post } from '../api/client';
import { isDemo, useSession } from '../auth/auth-client';
import type { Notifications } from './types';

const KEY = ['notifications'];
const POLL_EVERY = 2 * 60_000;

export function useCanBeNotified(): boolean {
  const { data: session } = useSession();

  return Boolean(session?.user && !isDemo(session.user));
}

export function useUnreadNotifications() {
  const canBeNotified = useCanBeNotified();

  return useQuery({
    queryKey: [...KEY, 'unread'],
    queryFn: ({ signal }) => getJson<{ count: number }>('notifications/unread', signal),
    enabled: canBeNotified,
    refetchInterval: POLL_EVERY,
    refetchOnWindowFocus: true,
    retry: false,
  });
}

export function useNotifications() {
  return useQuery({
    queryKey: [...KEY, 'list'],
    queryFn: ({ signal }) => getJson<Notifications>('notifications', signal),
    retry: false,
  });
}

export function useMarkNotificationsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => post('notifications/read', {}),
    onSuccess: () => queryClient.setQueryData([...KEY, 'unread'], { count: 0 }),
  });
}
