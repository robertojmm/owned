import type { DynamicModule } from '@nestjs/common';

import type { Nullish } from '@owned/custom-types';

import { InMemoryJobQueue } from './adapters/in-memory-job-queue';
import { VercelJobQueue } from './adapters/vercel-job-queue';
import { JobQueue } from './job-queue';

export interface JobQueueConfig {
  isOnVercel: boolean;
  redisUrl?: Nullish<string>;
}

export class JobQueueModule {
  static forRoot(config: JobQueueConfig, module?: Partial<{ global: boolean }>): DynamicModule {
    return {
      module: JobQueueModule,
      global: module?.global,
      providers: [{ provide: JobQueue, useFactory: () => createJobQueue(config) }],
      exports: [JobQueue],
    };
  }
}

async function createJobQueue({ isOnVercel, redisUrl }: JobQueueConfig): Promise<JobQueue> {
  if (isOnVercel) {
    return new VercelJobQueue();
  }
  if (redisUrl) {
    const { BullMqJobQueue } = await import('./adapters/bullmq-job-queue.js');

    return new BullMqJobQueue(redisUrl);
  }

  return new InMemoryJobQueue();
}
