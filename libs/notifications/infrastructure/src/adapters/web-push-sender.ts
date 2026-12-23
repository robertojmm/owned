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

    if (!vapid) {
      this.logger.warn('Push notifications are off: the VAPID keys are missing');
    }
  }

  get publicKey(): string | undefined {
    return this.vapid?.publicKey;
  }

  async send(subscription: PushSubscription, message: PushMessage): Promise<PushOutcome> {
    if (!this.vapid) {
      return 'sent';
    }

    const service = new URL(subscription.endpoint).host;

    try {
      const { statusCode } = await webPush.sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: { p256dh: subscription.p256dh, auth: subscription.auth },
        },
        JSON.stringify(message),
        { vapidDetails: this.vapid, TTL: TIME_TO_LIVE_IN_SECONDS, urgency: 'normal' },
      );

      this.logger.log({ message: 'Push sent', service, statusCode });

      return 'sent';
    } catch (error) {
      const statusCode = (error as { statusCode?: number }).statusCode;

      if (statusCode && GONE.has(statusCode)) {
        this.logger.log({ message: 'Push subscription gone', service, statusCode });

        return 'gone';
      }

      this.logger.warn({
        message: 'Push not delivered',
        service,
        statusCode,
        error: String(error),
      });

      return 'failed';
    }
  }
}
