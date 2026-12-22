import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';

import {
  type LookUpEditionDetailsInput,
  LookUpEditionDetailsUseCase,
} from '@owned/catalog-application';
import { JobQueue } from '@owned/job-queue';

export const LOOK_UP_EDITION_DETAILS = 'look-up-edition-details';
export const EDITIONS_PER_JOB = 10;

@Injectable()
export class LookUpEditionDetailsJob implements OnModuleInit {
  constructor(
    @Inject(JobQueue)
    private readonly jobs: JobQueue,
    @Inject(LookUpEditionDetailsUseCase)
    private readonly lookUpEditionDetails: LookUpEditionDetailsUseCase,
  ) {}

  onModuleInit(): void {
    this.jobs.handle<LookUpEditionDetailsInput>(LOOK_UP_EDITION_DETAILS, data =>
      this.lookUpEditionDetails.execute(data),
    );
  }
}
