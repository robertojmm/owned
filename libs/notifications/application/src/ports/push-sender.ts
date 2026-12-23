import type { PushSubscription } from './push-subscriptions';

export interface PushMessage {
  title: string;
  body: string;
  url: string;
  tag: string;
}

export type PushOutcome = 'sent' | 'gone' | 'failed';

export abstract class PushSender {
  abstract get publicKey(): string | undefined;
  abstract send(subscription: PushSubscription, message: PushMessage): Promise<PushOutcome>;
}
