import { Logger } from '@nestjs/common';
import { QueueClient } from '@vercel/queue';

import { DEFAULT_RETRY_POLICY, type Job, type JobOptions, JobQueue } from '../job-queue';

const TOPIC = 'jobs';

export class VercelJobQueue extends JobQueue {
  private readonly logger = new Logger(VercelJobQueue.name);

  readonly handleRequest: ReturnType<QueueClient['handleNodeCallback']>;

  constructor(
    private readonly client = new QueueClient(),
    policy = DEFAULT_RETRY_POLICY,
  ) {
    super();
    this.handleRequest = client.handleNodeCallback<Job>(job => this.run(job), {
      retry: (error, { messageId, deliveryCount }) => {
        this.logger.error({
          message: 'Job failed',
          messageId,
          attempt: deliveryCount,
          error: String(error),
        });

        return deliveryCount < policy.maxAttempts
          ? { afterSeconds: policy.delayInSeconds }
          : { acknowledge: true };
      },
    });
  }

  async add(job: Job, { delayInSeconds }: JobOptions = {}): Promise<void> {
    await this.client.send(TOPIC, job, { delaySeconds: delayInSeconds ?? 0 });
  }
}
