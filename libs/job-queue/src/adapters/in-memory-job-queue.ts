import { Logger, type OnModuleDestroy } from '@nestjs/common';

import { DEFAULT_RETRY_POLICY, type Job, type JobOptions, JobQueue } from '../job-queue';

const ONE_SECOND_IN_MS = 1_000;

export class InMemoryJobQueue extends JobQueue implements OnModuleDestroy {
  private readonly logger = new Logger(InMemoryJobQueue.name);
  private readonly timers = new Set<NodeJS.Timeout>();
  private lastRun: Promise<void> = Promise.resolve();

  constructor(private readonly policy = DEFAULT_RETRY_POLICY) {
    super();
  }

  async add(job: Job, { delayInSeconds }: JobOptions = {}): Promise<void> {
    this.schedule(structuredClone(job), 1, delayInSeconds ?? 0);
  }

  onModuleDestroy(): void {
    for (const timer of this.timers) {
      clearTimeout(timer);
    }
    this.timers.clear();
  }

  private schedule(job: Job, attempt: number, delayInSeconds: number): void {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      this.lastRun = this.lastRun.then(() => this.attempt(job, attempt));
    }, delayInSeconds * ONE_SECOND_IN_MS);

    this.timers.add(timer);
  }

  private async attempt(job: Job, attempt: number): Promise<void> {
    try {
      await this.run(job);
    } catch (error) {
      this.logger.error({ message: 'Job failed', job: job.name, attempt, error: String(error) });

      if (attempt < this.policy.maxAttempts) {
        this.schedule(job, attempt + 1, this.policy.delayInSeconds);
      }
    }
  }
}
