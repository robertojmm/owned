import { PGlite } from '@electric-sql/pglite';
import { CamelCasePlugin, Kysely, PGliteDialect } from 'kysely';

import { type Database, runMigrations } from '@owned/database';

export async function createDatabase(): Promise<Kysely<Database>> {
  const db = new Kysely<Database>({
    dialect: new PGliteDialect({ pglite: await PGlite.create() }),
    plugins: [new CamelCasePlugin()],
  });

  await runMigrations(db, { log() {} });

  return db;
}
