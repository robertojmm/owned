import 'reflect-metadata';
import { Logger } from '@nestjs/common';

import { configureApp } from './configure-app.js';
import { createApp } from './create-app.js';

async function bootstrap(): Promise<void> {
  const app = await createApp();
  configureApp(app);

  const port = process.env.PORT ?? 3000;
  await app.listen(port);

  Logger.log(`Application is running on port ${port}`);
}

bootstrap();
