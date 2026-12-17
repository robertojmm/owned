import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';

import {
  type IdentifyPendingBooksInput,
  IdentifyPendingBooksUseCase,
} from '@owned/collection-application';
import { JobQueue } from '@owned/job-queue';

import { IDENTIFY_PENDING_BOOKS } from './job-identification-queue';

@Injectable()
export class IdentifyPendingBooksJob implements OnModuleInit {
  constructor(
    @Inject(JobQueue)
    private readonly jobs: JobQueue,
    @Inject(IdentifyPendingBooksUseCase)
    private readonly identifyPendingBooks: IdentifyPendingBooksUseCase,
  ) {}

  onModuleInit(): void {
    this.jobs.handle<IdentifyPendingBooksInput>(IDENTIFY_PENDING_BOOKS, data =>
      this.identifyPendingBooks.execute(data),
    );
  }
}
