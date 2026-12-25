import type { ReviewRule } from '../legal/legal';
import type { Avatar } from '../profile/types';

export type NotificationKind =
  | 'follow'
  | 'helpful'
  | 'goal'
  | 'review-removed'
  | 'reports'
  | 'suggestions'
  | 'suggestion-accepted'
  | 'suggestion-edited'
  | 'suggestion-rejected'
  | 'book-shared'
  | 'share-rejected';

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  count: number;
  at: string;
  isRead: boolean;
  actor?: { username: string; name: string; avatar: Avatar };
  book?: { id: string; title: string };
  year?: number;
  rule?: ReviewRule;
  explanation?: string;
}

export interface Notifications {
  items: AppNotification[];
  unreadCount: number;
}
