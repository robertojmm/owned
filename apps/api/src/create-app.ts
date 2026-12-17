import { NestApplication, NestFactory } from '@nestjs/core';
import { Logger as PinoLogger } from 'nestjs-pino';

import { AppModule } from './app/app.module.js';
import { loadConfig } from './env/config.js';

export async function createApp(): Promise<NestApplication> {
  const app = await NestFactory.create<NestApplication>(AppModule.forRoot(await loadConfig()), {
    bufferLogs: true,
    bodyParser: false,
  });
  app.useLogger(app.get(PinoLogger));

  return app;
}
