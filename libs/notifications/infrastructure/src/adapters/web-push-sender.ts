import { Logger } from '@nestjs/common';
import webPush from 'web-push';

import {
  type PushMessage,
  type PushOutcome,
  PushSender,
  type PushSubscription,
} from '@owned/notifications-application';

export interface VapidConfig {
  publicKey: string;
  privateKey: string;
  subject: string;
}

const GONE = new Set([404, 410]);
const TIME_TO_LIVE_IN_SECONDS = 24 * 60 * 60;

export class WebPushSender extends PushSender {
  private readonly logger = new Logger(WebPushSender.name);

  constructor(private readonly vapid?: VapidConfig) {
    super();
  }

  get publicKey(): string | undefined {
    return this.vapid?.publicKey;
  }

  async send(subscription: PushSubscription, message: PushMessage): Promise<PushOutcome> {
    if (!this.vapid) {
      return 'sent';
    }

    try {
      await webPush.sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: { p256dh: subscription.p256dh, auth: subscription.auth },
        },
        JSON.stringify(message),
        { vapidDetails: this.vapid, TTL: TIME_TO_LIVE_IN_SECONDS, urgency: 'normal' },
      );

      return 'sent';
    } catch (error) {
      const statusCode = (error as { statusCode?: number }).statusCode;

      if (statusCode && GONE.has(statusCode)) {
        return 'gone';
      }

      this.logger.warn({ message: 'Push not delivered', statusCode, error: String(error) });

      return 'failed';
    }
  }
}
