import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';

import { JobQueue } from '@owned/job-queue';
import { type SendPushInput, SendPushUseCase } from '@owned/notifications-application';

import { SEND_PUSH } from '../adapters/job-push-requests';

@Injectable()
export class SendPushJob implements OnModuleInit {
  constructor(
    @Inject(JobQueue) private readonly jobs: JobQueue,
    @Inject(SendPushUseCase) private readonly sendPush: SendPushUseCase,
  ) {}

  onModuleInit(): void {
    this.jobs.handle<SendPushInput>(SEND_PUSH, data => this.sendPush.execute(data));
  }
}
