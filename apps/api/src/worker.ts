import 'reflect-metadata';
import { Logger } from '@nestjs/common';

import { configureWorker } from './configure-worker.js';
import { createApp } from './create-app.js';

async function bootstrap(): Promise<void> {
  const app = await createApp();
  configureWorker(app);

  const port = process.env.PORT ?? 3000;
  await app.listen(port);

  Logger.log(`Worker is running on port ${port}`);
}

bootstrap();
