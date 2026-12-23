import { type Clock, Query } from '@owned/domain-driven-design-application';

import type { NotificationInbox } from '../ports/notification-inbox';
import type { ReachedGoals } from '../ports/reached-goals';
import type { InboxNotifier } from '../services/inbox-notifier';
import { type NotificationsView, toNotificationView } from '../views/notification-view';

export const NOTIFICATIONS_KEPT_DAYS = 90;
export const NOTIFICATIONS_SHOWN = 50;

const DAY = 24 * 60 * 60 * 1000;

export class ListNotificationsQuery extends Query<{ userId: string }, NotificationsView> {
  constructor(
    private readonly inbox: NotificationInbox,
    private readonly goals: ReachedGoals,
    private readonly notifier: InboxNotifier,
    private readonly clock: Clock,
  ) {
    super();
  }

  async execute({ userId }: { userId: string }): Promise<NotificationsView> {
    const now = this.clock.now();
    const year = now.getUTCFullYear();

    for (const reached of await this.goals.findUnnoticed(year, userId)) {
      await this.notifier.goalReached(reached, year, false);
    }

    const since = new Date(now.getTime() - NOTIFICATIONS_KEPT_DAYS * DAY);
    const [items, unreadCount] = await Promise.all([
      this.inbox.list(userId, since, NOTIFICATIONS_SHOWN),
      this.inbox.countUnread(userId, since),
    ]);

    return { items: items.map(toNotificationView), unreadCount };
  }
}

export class CountUnreadNotificationsQuery extends Query<{ userId: string }, { count: number }> {
  constructor(
    private readonly inbox: NotificationInbox,
    private readonly goals: ReachedGoals,
    private readonly notifier: InboxNotifier,
    private readonly clock: Clock,
  ) {
    super();
  }

  async execute({ userId }: { userId: string }): Promise<{ count: number }> {
    const now = this.clock.now();
    const year = now.getUTCFullYear();

    for (const reached of await this.goals.findUnnoticed(year, userId)) {
      await this.notifier.goalReached(reached, year, false);
    }

    const since = new Date(now.getTime() - NOTIFICATIONS_KEPT_DAYS * DAY);

    return { count: await this.inbox.countUnread(userId, since) };
  }
}
