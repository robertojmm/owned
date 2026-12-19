import { DynamicModule } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { TerminusModule } from '@nestjs/terminus';
import { LoggerModule } from 'nestjs-pino';

import { AuthModule } from '@owned/auth';
import { CatalogModule } from '@owned/catalog-infrastructure';
import { CollectionModule } from '@owned/collection-infrastructure';
import { DatabaseModule } from '@owned/database';
import { JobQueueModule } from '@owned/job-queue';
import { ReadingModule } from '@owned/reading-infrastructure';
import { SyncModule } from '@owned/sync-server';
import { TemporaryStoreModule } from '@owned/temporary-store';

import { APP_CONFIG, AppConfig } from '../app.config.js';
import { CronController } from '../cron.controller.js';
import { ExceptionFilter } from '../exception.filter.js';
import { HealthCheckController } from '../health-check.controller.js';
import { REDACTED, redactHeaders } from './log-redaction.js';

export class AppModule {
  static forRoot(config: AppConfig): DynamicModule {
    return {
      module: AppModule,
      imports: [
        LoggerModule.forRoot({
          pinoHttp: {
            level: config.environment === 'prod' ? 'info' : 'debug',
            transport:
              config.environment === 'prod'
                ? undefined
                : { target: 'pino-pretty', options: { singleLine: true, colorize: true } },
            serializers: {
              req: req => ({
                ...req,
                headers: redactHeaders(req.headers),
                remoteAddress: REDACTED,
              }),
              res: res => ({ ...res, headers: redactHeaders(res.headers ?? {}) }),
            },
          },
        }),
        TerminusModule,
        AuthModule.forRoot(
          {
            secret: config.secret,
            url: config.backendUrl,
          },
          { global: true },
        ),
        DatabaseModule.forRoot({ url: config.databaseUrl }, { global: true }),
        TemporaryStoreModule.forRoot({ redisUrl: config.redisUrl }, { global: true }),
        JobQueueModule.forRoot(
          { isOnVercel: config.isOnVercel, redisUrl: config.redisUrl },
          { global: true },
        ),
        CatalogModule,
        CollectionModule,
        ReadingModule,
        SyncModule,
      ],
      controllers: [HealthCheckController, CronController],
      providers: [
        {
          provide: APP_CONFIG,
          useValue: config,
        },
        {
          provide: APP_FILTER,
          useClass: ExceptionFilter,
        },
      ],
    };
  }
}
