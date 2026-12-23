import { UseCase } from '@owned/domain-driven-design-application';

import type { NotificationInbox } from '../ports/notification-inbox';
import type { PushSender } from '../ports/push-sender';
import type { PushSubscriptions } from '../ports/push-subscriptions';
import { describeNotice } from '../services/describe-notice';

export interface SendPushInput {
  notificationId: string;
}

export class SendPushUseCase extends UseCase<SendPushInput, number> {
  constructor(
    private readonly inbox: NotificationInbox,
    private readonly subscriptions: PushSubscriptions,
    private readonly sender: PushSender,
  ) {
    super();
  }

  async execute({ notificationId }: SendPushInput): Promise<number> {
    const item = await this.inbox.find(notificationId);

    if (!item || item.isRead) {
      return 0;
    }

    const subscriptions = await this.subscriptions.findFor(item.userId);

    for (const subscription of subscriptions) {
      const outcome = await this.sender.send(
        subscription,
        describeNotice(item, subscription.locale),
      );

      if (outcome === 'gone') {
        await this.subscriptions.forget(subscription.endpoint);
      }
    }

    return subscriptions.length;
  }
}
