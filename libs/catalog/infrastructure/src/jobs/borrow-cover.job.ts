import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';

import { type BorrowCoverInput, BorrowCoverUseCase } from '@owned/catalog-application';
import { JobQueue } from '@owned/job-queue';

export const BORROW_COVER = 'borrow-cover';

@Injectable()
export class BorrowCoverJob implements OnModuleInit {
  constructor(
    @Inject(JobQueue)
    private readonly jobs: JobQueue,
    @Inject(BorrowCoverUseCase)
    private readonly borrowCover: BorrowCoverUseCase,
  ) {}

  onModuleInit(): void {
    this.jobs.handle<BorrowCoverInput>(BORROW_COVER, data => this.borrowCover.execute(data));
  }
}
