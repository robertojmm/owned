import { UseCase } from '@owned/domain-driven-design-application';

import type { NotificationInbox } from '../ports/notification-inbox';
import type { PushSender } from '../ports/push-sender';
import type { PushSubscriptions } from '../ports/push-subscriptions';
import { describeNotice } from '../services/describe-notice';

export interface SendPushInput {
  notificationId: string;
}

export class SendPushUseCase extends UseCase<SendPushInput, void> {
  constructor(
    private readonly inbox: NotificationInbox,
    private readonly subscriptions: PushSubscriptions,
    private readonly sender: PushSender,
  ) {
    super();
  }

  async execute({ notificationId }: SendPushInput): Promise<void> {
    const item = await this.inbox.find(notificationId);

    if (!item || item.isRead) {
      return;
    }

    for (const subscription of await this.subscriptions.findFor(item.userId)) {
      const outcome = await this.sender.send(
        subscription,
        describeNotice(item, subscription.locale),
      );

      if (outcome === 'gone') {
        await this.subscriptions.forget(subscription.endpoint);
      }
    }
  }
}
