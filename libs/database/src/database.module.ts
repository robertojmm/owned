import {
  DynamicModule,
  Inject,
  Logger,
  Module,
  type OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { CamelCasePlugin, Kysely, PostgresDialect } from 'kysely';
import { Pool } from 'pg';

import type { Database } from './database.type.js';
import { runMigrations } from './migration-runner.js';

interface DatabaseConfiguration {
  url: string;
}

export const DATABASE_CONNECTION = Symbol('DATABASE_CONNECTION');
export const DATABASE_POOL = Symbol('DATABASE_POOL');

@Module({})
export class DatabaseModule implements OnModuleInit, OnModuleDestroy {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly connection: Kysely<Database>,
    @Inject(Logger)
    private readonly logger: Logger,
  ) {}

  static forRoot(
    config: DatabaseConfiguration,
    module: Partial<{ global: boolean }>,
  ): DynamicModule {
    const logger = new Logger('Database Module');
    logger.log(`Opening connection to ${new URL(config.url).host}`);

    const pool = new Pool({ connectionString: config.url });
    // Otherwise, the process would crash when the database closes an idle connection.
    pool.on('error', error => logger.error(error.message));

    return {
      module: DatabaseModule,
      global: module.global,
      providers: [
        { provide: Logger, useValue: logger },
        {
          provide: DATABASE_POOL,
          useValue: pool,
        },
        {
          provide: DATABASE_CONNECTION,
          useFactory() {
            return new Kysely<Database>({
              dialect: new PostgresDialect({ pool }),
              plugins: [new CamelCasePlugin()],
            });
          },
        },
      ],
      exports: [DATABASE_CONNECTION, DATABASE_POOL],
    };
  }

  async onModuleInit() {
    await runMigrations(this.connection, this.logger);
  }

  async onModuleDestroy(): Promise<void> {
    this.logger.log('Closing connection');
    await this.connection.destroy();
  }
}
