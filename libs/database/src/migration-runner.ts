import { inspect } from 'node:util';
import { type Kysely } from 'kysely';
import { Migrator } from 'kysely/migration';

import { UnknownAny } from '@owned/custom-types';

import { MIGRATIONS } from './migrations';

export async function runMigrations(
  db: Kysely<UnknownAny>,
  logger: {
    log(...args: unknown[]): void;
  },
) {
  const migrator = new Migrator({
    db,
    migrationTableName: '_migrations',
    migrationLockTableName: '_migration_lock',

    provider: { getMigrations: async () => MIGRATIONS },
  });

  const migrationResult = await migrator.migrateToLatest();
  const failedMigration = migrationResult.results?.find(migration => migration.status === 'Error');

  if (migrationResult.error) {
    throw new Error(
      `[${failedMigration?.migrationName}] Migrations has failed: ${migrationResult.error instanceof Error ? migrationResult.error.message : 'check cause'}`,
      { cause: migrationResult.error },
    );
  }

  const migrationsRunned = migrationResult.results?.reduce(
    (counts, migration) => {
      counts[migration.status]++;

      return counts;
    },
    {
      Success: 0,
      Error: 0,
      NotExecuted: 0,
    },
  ) ?? {
    Success: 0,
    Error: 0,
    NotExecuted: 0,
  };

  logger.log(
    `Migration run ${failedMigration ? 'with errors' : 'successfully'}: ${inspect(migrationsRunned, { colors: false })}`,
  );

  if (failedMigration) {
    throw new Error(`Migration "${failedMigration.migrationName}" failed`, {
      cause: migrationResult.error,
    });
  }
}
