import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getJson, post } from '../api/client';
import { isDemo, useSession } from '../auth/auth-client';
import { playSound } from '../sounds/play-sound';
import type { Notifications } from './types';

const KEY = ['notifications'];
const POLL_EVERY = 2 * 60_000;

let lastUnread: { userId: string; count: number } | undefined;

function noticeNewOnes(userId: string, count: number) {
  if (lastUnread?.userId === userId && count > lastUnread.count) {
    playSound('notice');
  }
  lastUnread = { userId, count };
}

export function useCanBeNotified(): boolean {
  const { data: session } = useSession();

  return Boolean(session?.user && !isDemo(session.user));
}

export function useUnreadNotifications() {
  const canBeNotified = useCanBeNotified();
  const userId = useSession().data?.user.id ?? '';

  return useQuery({
    queryKey: [...KEY, 'unread'],
    queryFn: async ({ signal }) => {
      const unread = await getJson<{ count: number }>('notifications/unread', signal);
      noticeNewOnes(userId, unread.count);

      return unread;
    },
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
    onSuccess: () => {
      if (lastUnread) {
        lastUnread = { ...lastUnread, count: 0 };
      }
      queryClient.setQueryData([...KEY, 'unread'], { count: 0 });
    },
  });
}
