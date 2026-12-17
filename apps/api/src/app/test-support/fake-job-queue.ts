import { type Job, type JobOptions, JobQueue } from '@owned/job-queue';

export class FakeJobQueue extends JobQueue {
  readonly jobs: (Job & JobOptions)[] = [];

  async add(job: Job, options: JobOptions = {}): Promise<void> {
    this.jobs.push({ ...structuredClone(job), ...options });
  }

  async runAll(): Promise<void> {
    for (const job of this.jobs.splice(0)) {
      await this.run(job);
    }
  }
}
