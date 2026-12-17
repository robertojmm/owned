import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { Logger } from '@nestjs/common';

import { type Job, JobQueue } from '@owned/job-queue';
import { Isbn } from '@owned/shared-kernel';

import { JobIdentificationQueue } from './job-identification-queue';

class FakeJobQueue extends JobQueue {
  readonly jobs: Job[] = [];
  isDown = false;

  async add(job: Job): Promise<void> {
    if (this.isDown) {
      throw new Error('down');
    }
    this.jobs.push(job);
  }
}

const isbn = Isbn.fromString('9788466356961');

describe('JobIdentificationQueue', () => {
  Logger.overrideLogger(false);

  test('splits the books into jobs', async () => {
    const jobs = new FakeJobQueue();

    await new JobIdentificationQueue(jobs).request(Array(23).fill(isbn), { delayInSeconds: 0 });

    const sizes = jobs.jobs.map(({ data }) => (data as { isbns: string[] }).isbns.length);
    assert.deepEqual(sizes, [10, 10, 3]);
  });

  test('a failure of the queue is not a failure of the reader', async () => {
    const jobs = new FakeJobQueue();
    jobs.isDown = true;

    await new JobIdentificationQueue(jobs).request([isbn], { delayInSeconds: 0 });
  });
});
