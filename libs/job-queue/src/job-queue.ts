import type { Nullish } from '@owned/custom-types';

export interface Job {
  name: string;
  data: unknown;
}

export interface JobOptions {
  delayInSeconds?: Nullish<number>;
}

export interface RetryPolicy {
  maxAttempts: number;
  delayInSeconds: number;
}

export const DEFAULT_RETRY_POLICY: RetryPolicy = { maxAttempts: 5, delayInSeconds: 60 };

export type JobHandler<Data> = (data: Data) => Promise<void>;

export abstract class JobQueue {
  private readonly handlers = new Map<string, JobHandler<never>>();

  abstract add(job: Job, options?: JobOptions): Promise<void>;

  handle<Data>(name: string, handler: JobHandler<Data>): void {
    this.handlers.set(name, handler);
  }

  protected async run({ name, data }: Job): Promise<void> {
    const handler = this.handlers.get(name);

    if (!handler) {
      throw new Error(`Nobody handles the job '${name}'`);
    }

    await handler(data as never);
  }
}
