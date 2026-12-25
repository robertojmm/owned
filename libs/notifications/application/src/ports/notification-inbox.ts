import type { AvatarPrimitives } from '@owned/reading-domain';

import type { ReviewRule } from '../value-objects/review-rule';

export type NoticeKind =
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

export interface Notice {
  userId: string;
  kind: NoticeKind;
  key: string;
  actorId?: string;
  reviewId?: string;
  bookId?: string;
  year?: number;
  rule?: ReviewRule;
  explanation?: string;
}

export interface NoticeActor {
  username: string;
  name: string;
  avatar: AvatarPrimitives;
}

export interface InboxItem {
  id: string;
  userId: string;
  kind: NoticeKind;
  count: number;
  at: Date;
  isRead: boolean;
  actor?: NoticeActor;
  book?: { id: string; title: string };
  year?: number;
  rule?: ReviewRule;
  explanation?: string;
}

export abstract class NotificationInbox {
  abstract add(notice: Notice): Promise<string>;
  abstract withdraw(notice: Pick<Notice, 'userId' | 'kind' | 'key'>): Promise<void>;
  abstract find(id: string): Promise<InboxItem | undefined>;
  abstract list(userId: string, since: Date, limit: number): Promise<InboxItem[]>;
  abstract countUnread(userId: string, since: Date): Promise<number>;
  abstract markAllRead(userId: string): Promise<void>;
  abstract forgetBefore(date: Date): Promise<number>;
  abstract findAdminIds(): Promise<string[]>;
  abstract findCuratorIds(): Promise<string[]>;
}
