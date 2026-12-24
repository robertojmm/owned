import { Generated } from 'kysely';

export interface NotificationTables {
  notification: NotificationTuple;
  pushSubscription: PushSubscriptionTuple;
}

export interface NotificationTuple {
  id: Generated<string>;
  userId: string;
  kind: string;
  groupKey: string;
  actorId: string | null;
  reviewId: string | null;
  bookId: string | null;
  year: number | null;
  rule: string | null;
  explanation: string | null;
  count: Generated<number>;
  readAt: Date | null;
  createdAt: Generated<Date>;
  updatedAt: Generated<Date>;
}

export interface PushSubscriptionTuple {
  endpoint: string;
  userId: string;
  p256dh: string;
  auth: string;
  locale: string;
  createdAt: Generated<Date>;
}
