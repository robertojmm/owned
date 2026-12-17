import { Logger } from '@nestjs/common';

import { IdentificationQueue, type IdentifyPendingBooksInput } from '@owned/collection-application';
import type { JobQueue } from '@owned/job-queue';
import type { Isbn } from '@owned/shared-kernel';

export const IDENTIFY_PENDING_BOOKS = 'identify-pending-books';
export const BOOKS_PER_JOB = 10;

export class JobIdentificationQueue extends IdentificationQueue {
  private readonly logger = new Logger(JobIdentificationQueue.name);

  constructor(private readonly jobs: JobQueue) {
    super();
  }

  async request(
    isbns: readonly Isbn[],
    { delayInSeconds, attempt = 1 }: { delayInSeconds: number; attempt?: number },
  ): Promise<void> {
    try {
      for (let start = 0; start < isbns.length; start += BOOKS_PER_JOB) {
        const data: IdentifyPendingBooksInput = {
          isbns: isbns.slice(start, start + BOOKS_PER_JOB).map(isbn => isbn.toPrimitives()),
          attempt,
        };
        await this.jobs.add({ name: IDENTIFY_PENDING_BOOKS, data }, { delayInSeconds });
      }
    } catch (error) {
      this.logger.error({
        message: 'Pending books left for the daily check',
        error: String(error),
      });
    }
  }
}
