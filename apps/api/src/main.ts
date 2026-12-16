import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestApplication, NestFactory } from '@nestjs/core';
import { Logger as PinoLogger } from 'nestjs-pino';

import { AppModule } from './app/app.module.js';
import { AppConfig } from './app.config.js';
import { configureApp } from './configure-app.js';
import { loadConfig } from './env/config.js';

async function bootstrap(getConfig: () => Promise<AppConfig>): Promise<void> {
  const config = await getConfig();

  const app = await NestFactory.create<NestApplication>(AppModule.forRoot(config), {
    bufferLogs: true,
    bodyParser: false,
  });
  configureApp(app);

  app.useLogger(app.get(PinoLogger));

  const port = process.env.PORT ?? 3000;
  await app.listen(port);

  Logger.log(`Application is running on port ${port}`);
}

bootstrap(loadConfig);
