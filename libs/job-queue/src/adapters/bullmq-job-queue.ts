import { Logger, type OnApplicationBootstrap, type OnModuleDestroy } from '@nestjs/common';
import { Queue, Worker } from 'bullmq';
import { createClient } from 'redis';

import { DEFAULT_RETRY_POLICY, type Job, type JobOptions, JobQueue } from '../job-queue';

const ONE_SECOND_IN_MS = 1_000;
const FINISHED_JOBS_KEPT = 100;

export class BullMqJobQueue extends JobQueue implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(BullMqJobQueue.name);
  private readonly client;
  private readonly queue: Queue;
  private worker?: Worker;

  constructor(
    url: string,
    private readonly policy = DEFAULT_RETRY_POLICY,
    private readonly name = 'owned-jobs',
  ) {
    super();
    this.client = createClient({ url });
    this.client.on('error', error => this.logger.error(error));
    this.queue = new Queue(name, { connection: this.client });
    this.queue.on('error', error => this.logger.error(error));
  }

  async add({ name, data }: Job, { delayInSeconds }: JobOptions = {}): Promise<void> {
    await this.queue.add(name, data, {
      delay: (delayInSeconds ?? 0) * ONE_SECOND_IN_MS,
      attempts: this.policy.maxAttempts,
      backoff: { type: 'fixed', delay: this.policy.delayInSeconds * ONE_SECOND_IN_MS },
      removeOnComplete: FINISHED_JOBS_KEPT,
      removeOnFail: FINISHED_JOBS_KEPT,
    });
  }

  onApplicationBootstrap(): void {
    this.worker = new Worker(this.name, ({ name, data }) => this.run({ name, data }), {
      connection: this.client,
      concurrency: 1,
    });
    this.worker.on('error', error => this.logger.error(error));
    this.worker.on('failed', (job, error) =>
      this.logger.error({
        message: 'Job failed',
        job: job?.name,
        attempt: job?.attemptsMade,
        error: String(error),
      }),
    );
  }

  async onModuleDestroy(): Promise<void> {
    await this.worker?.close();
    await this.queue.close();

    if (this.client.isOpen) {
      this.client.destroy();
    }
  }
}
