import { UseCase } from '@owned/domain-driven-design-application';

import type { NotificationInbox } from '../ports/notification-inbox';

export class MarkNotificationsReadUseCase extends UseCase<{ userId: string }, void> {
  constructor(private readonly inbox: NotificationInbox) {
    super();
  }

  execute({ userId }: { userId: string }): Promise<void> {
    return this.inbox.markAllRead(userId);
  }
}
