import { Logger } from '@nestjs/common';

import { type BorrowCoverInput, CoverSearches } from '@owned/catalog-application';
import type { JobQueue } from '@owned/job-queue';
import type { BookId } from '@owned/shared-kernel';

import { BORROW_COVER } from '../jobs/borrow-cover.job';

export class JobCoverSearches extends CoverSearches {
  private readonly logger = new Logger(JobCoverSearches.name);

  constructor(private readonly jobs: JobQueue) {
    super();
  }

  async request(bookId: BookId): Promise<void> {
    const data: BorrowCoverInput = { bookId: bookId.toPrimitives() };

    try {
      await this.jobs.add({ name: BORROW_COVER, data });
    } catch (error) {
      this.logger.error({ message: 'Cover left unborrowed', error: String(error) });
    }
  }
}
