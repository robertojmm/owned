import { Inject, Injectable, Logger, type OnModuleInit } from '@nestjs/common';

import { JobQueue } from '@owned/job-queue';
import { type SendPushInput, SendPushUseCase } from '@owned/notifications-application';

import { SEND_PUSH } from '../adapters/job-push-requests';

@Injectable()
export class SendPushJob implements OnModuleInit {
  private readonly logger = new Logger(SendPushJob.name);

  constructor(
    @Inject(JobQueue) private readonly jobs: JobQueue,
    @Inject(SendPushUseCase) private readonly sendPush: SendPushUseCase,
  ) {}

  onModuleInit(): void {
    this.jobs.handle<SendPushInput>(SEND_PUSH, async data => {
      const devices = await this.sendPush.execute(data);

      this.logger.log({ message: 'Push handled', notificationId: data.notificationId, devices });
    });
  }
}
