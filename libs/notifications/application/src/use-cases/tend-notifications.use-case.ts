import { type Clock, UseCase } from '@owned/domain-driven-design-application';

import type { NotificationInbox } from '../ports/notification-inbox';
import type { ReachedGoals } from '../ports/reached-goals';
import { NOTIFICATIONS_KEPT_DAYS } from '../queries/list-notifications.query';
import type { InboxNotifier } from '../services/inbox-notifier';

const DAY = 24 * 60 * 60 * 1000;

export class TendNotificationsUseCase extends UseCase<void, void> {
  constructor(
    private readonly inbox: NotificationInbox,
    private readonly goals: ReachedGoals,
    private readonly notifier: InboxNotifier,
    private readonly clock: Clock,
  ) {
    super();
  }

  async execute(): Promise<void> {
    const now = this.clock.now();
    const year = now.getUTCFullYear();

    for (const userId of await this.goals.findUnnoticed(year)) {
      await this.notifier.goalReached(userId, year, true);
    }

    await this.inbox.forgetBefore(new Date(now.getTime() - NOTIFICATIONS_KEPT_DAYS * DAY));
  }
}
