import { DynamicModule } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { TerminusModule } from '@nestjs/terminus';
import { LoggerModule } from 'nestjs-pino';

import { AccountModule } from '@owned/account-infrastructure';
import { AdminModule } from '@owned/admin-infrastructure';
import { AuthModule } from '@owned/auth';
import { CatalogModule } from '@owned/catalog-infrastructure';
import { CollectionModule } from '@owned/collection-infrastructure';
import { DatabaseModule } from '@owned/database';
import { JobQueueModule } from '@owned/job-queue';
import { NotificationsModule } from '@owned/notifications-infrastructure';
import { ReadingModule } from '@owned/reading-infrastructure';
import { SocialModule } from '@owned/social-infrastructure';
import { SyncModule } from '@owned/sync-server';
import { TemporaryStoreModule } from '@owned/temporary-store';

import { APP_CONFIG, AppConfig } from '../app.config.js';
import { CronController } from '../cron.controller.js';
import { ExceptionFilter } from '../exception.filter.js';
import { HealthCheckController } from '../health-check.controller.js';
import { redactHeaders, redactRequest } from './log-redaction.js';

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
              req: redactRequest,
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
        NotificationsModule.forRoot({ vapid: config.vapid }, { global: true }),
        AccountModule,
        AdminModule,
        CatalogModule,
        CollectionModule,
        ReadingModule,
        SocialModule,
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
