import type { NestApplication } from '@nestjs/core';

import { JobQueue, VercelJobQueue } from '@owned/job-queue';

export function configureWorker(app: NestApplication): void {
  const queue = app.get(JobQueue, { strict: false });

  if (!(queue instanceof VercelJobQueue)) {
    throw new Error('The worker is only for Vercel: elsewhere, the API runs the jobs itself');
  }

  app.useBodyParser('json');
  app.getHttpAdapter().getInstance().post('/*splat', queue.handleRequest);
}
