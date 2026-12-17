import type { Kysely } from 'kysely';

const TABLES = ['owned_book', 'wanted_book'] as const;

export async function up(db: Kysely<unknown>): Promise<void> {
  for (const table of TABLES) {
    await db.schema
      .alterTable(table)
      .addColumn('label_title', 'text')
      .addColumn('label_cover_url', 'text')
      .execute();
  }
}

export async function down(db: Kysely<unknown>): Promise<void> {
  for (const table of TABLES) {
    await db.schema
      .alterTable(table)
      .dropColumn('label_title')
      .dropColumn('label_cover_url')
      .execute();
  }
}
