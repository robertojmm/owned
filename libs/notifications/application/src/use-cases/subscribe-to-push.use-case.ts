import { UseCase } from '@owned/domain-driven-design-application';

import type { PushSubscription, PushSubscriptions } from '../ports/push-subscriptions';

export const MAX_PUSH_DEVICES = 10;

export class SubscribeToPushUseCase extends UseCase<PushSubscription, void> {
  constructor(private readonly subscriptions: PushSubscriptions) {
    super();
  }

  async execute(subscription: PushSubscription): Promise<void> {
    await this.subscriptions.save(subscription);
    await this.subscriptions.keepNewest(subscription.userId, MAX_PUSH_DEVICES);
  }
}

export class UnsubscribeFromPushUseCase extends UseCase<
  { userId: string; endpoint: string },
  void
> {
  constructor(private readonly subscriptions: PushSubscriptions) {
    super();
  }

  execute({ userId, endpoint }: { userId: string; endpoint: string }): Promise<void> {
    return this.subscriptions.remove(userId, endpoint);
  }
}
