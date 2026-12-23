import { Logger } from '@nestjs/common';

import type { JobQueue } from '@owned/job-queue';
import { PushRequests, type SendPushInput } from '@owned/notifications-application';

export const SEND_PUSH = 'send-push';

export class JobPushRequests extends PushRequests {
  private readonly logger = new Logger(JobPushRequests.name);

  constructor(private readonly jobs: JobQueue) {
    super();
  }

  async request(notificationId: string): Promise<void> {
    const data: SendPushInput = { notificationId };

    try {
      await this.jobs.add({ name: SEND_PUSH, data });
    } catch (error) {
      this.logger.warn({ message: 'Push not queued', notificationId, error: String(error) });
    }
  }
}
