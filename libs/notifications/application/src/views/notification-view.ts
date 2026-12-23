import type { InboxItem, NoticeActor, NoticeKind } from '../ports/notification-inbox';

export interface NotificationView {
  id: string;
  kind: NoticeKind;
  count: number;
  at: Date;
  isRead: boolean;
  actor?: NoticeActor;
  book?: { id: string; title: string };
  year?: number;
}

export interface NotificationsView {
  items: NotificationView[];
  unreadCount: number;
}

export function toNotificationView(item: InboxItem): NotificationView {
  return {
    id: item.id,
    kind: item.kind,
    count: item.count,
    at: item.at,
    isRead: item.isRead,
    ...(item.actor && { actor: item.actor }),
    ...(item.book && { book: item.book }),
    ...(item.year !== undefined && { year: item.year }),
  };
}
