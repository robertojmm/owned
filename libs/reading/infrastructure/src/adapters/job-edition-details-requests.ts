import { Logger } from '@nestjs/common';

import type { LookUpEditionDetailsInput } from '@owned/catalog-application';
import { EDITIONS_PER_JOB, LOOK_UP_EDITION_DETAILS } from '@owned/catalog-infrastructure';
import type { JobQueue } from '@owned/job-queue';
import { EditionDetailsRequests } from '@owned/reading-application';

export class JobEditionDetailsRequests extends EditionDetailsRequests {
  private readonly logger = new Logger(JobEditionDetailsRequests.name);

  constructor(private readonly jobs: JobQueue) {
    super();
  }

  async request(isbns: readonly string[]): Promise<void> {
    try {
      for (let start = 0; start < isbns.length; start += EDITIONS_PER_JOB) {
        const data: LookUpEditionDetailsInput = {
          isbns: isbns.slice(start, start + EDITIONS_PER_JOB),
        };
        await this.jobs.add({ name: LOOK_UP_EDITION_DETAILS, data });
      }
    } catch (error) {
      this.logger.error({ message: 'Page counts left unknown', error: String(error) });
    }
  }
}
